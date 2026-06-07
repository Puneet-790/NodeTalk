import { randomUUID } from 'crypto';
import { supabase } from './supabase';
import { canAddToGroup } from './privacy';
import type { Group, GroupMember } from '@nodetalk/shared';

const MAX_GROUP_MEMBERS = 250;

function uuid() {
  return randomUUID();
}

export interface GroupWithMembers extends Group {
  members: GroupMember[];
}

async function getActorName(userId: string): Promise<string> {
  const { data } = await supabase
    .from('users')
    .select('name')
    .eq('id', userId)
    .single();
  return data?.name || 'Unknown';
}

async function createSystemMessage(chatId: string, content: string) {
  const systemId = '00000000-0000-0000-0000-000000000000';

  const { data: message, error } = await supabase
    .from('messages')
    .insert({
      chat_id: chatId,
      sender_id: systemId,
      message_type: 'system',
      content,
    })
    .select('*, sender:sender_id(id, name, username, profile_picture, profile_picture_thumbnail)')
    .single();

  if (error || !message) return null;

  const { data: participants } = await supabase
    .from('chat_participants')
    .select('user_id')
    .eq('chat_id', chatId);

  const userIds = (participants || []).map((p) => p.user_id);
  const receipts = userIds.map((uid) => ({
    message_id: message.id,
    user_id: uid,
  }));

  if (receipts.length > 0) {
    await supabase.from('message_receipts').insert(receipts);
  }

  return {
    ...message,
    sender: message.sender || {
      id: systemId,
      name: 'System',
      username: 'system',
      profile_picture: null,
      profile_picture_thumbnail: null,
    },
    receipt: null,
  };
}

async function getGroupChatId(groupId: string): Promise<string | null> {
  const { data } = await supabase
    .from('chats')
    .select('id')
    .eq('id', groupId)
    .eq('chat_type', 'group')
    .maybeSingle();
  return data?.id || null;
}

export async function createGroup(
  ownerId: string,
  name: string,
  photo?: string | null,
  description?: string,
  memberIds: string[] = [],
): Promise<GroupWithMembers> {
  if (!name || name.trim().length === 0) {
    throw new Error('Group name is required');
  }

  const allMemberIds = [...new Set([ownerId, ...memberIds])];

  if (allMemberIds.length > MAX_GROUP_MEMBERS) {
    throw new Error(`Group cannot exceed ${MAX_GROUP_MEMBERS} members`);
  }

  const groupId = uuid();

  const { error: chatErr } = await supabase
    .from('chats')
    .insert({ id: groupId, chat_type: 'group' });

  if (chatErr) throw new Error('Failed to create chat');

  const { error: groupErr } = await supabase
    .from('groups')
    .insert({
      id: groupId,
      name: name.trim(),
      photo: photo || null,
      description: description || '',
      owner_id: ownerId,
    });

  if (groupErr) {
    await supabase.from('chats').delete().eq('id', groupId);
    throw new Error('Failed to create group');
  }

  const chatParticipantRows = allMemberIds.map((userId) => ({
    chat_id: groupId,
    user_id: userId,
  }));

  const { error: cpErr } = await supabase
    .from('chat_participants')
    .insert(chatParticipantRows);

  if (cpErr) {
    await supabase.from('groups').delete().eq('id', groupId);
    await supabase.from('chats').delete().eq('id', groupId);
    throw new Error('Failed to add chat participants');
  }

  const memberRows = allMemberIds.map((userId) => ({
    group_id: groupId,
    user_id: userId,
    role: userId === ownerId ? 'owner' as const : 'member' as const,
  }));

  const { error: gmErr } = await supabase
    .from('group_members')
    .insert(memberRows);

  if (gmErr) {
    await supabase.from('groups').delete().eq('id', groupId);
    await supabase.from('chats').delete().eq('id', groupId);
    throw new Error('Failed to add group members');
  }

  const ownerName = await getActorName(ownerId);
  await createSystemMessage(groupId, `${ownerName} created the group`);

  const { data: group } = await supabase
    .from('groups')
    .select('*')
    .eq('id', groupId)
    .single();

  const { data: members } = await supabase
    .from('group_members')
    .select('*')
    .eq('group_id', groupId);

  return { ...group!, members: members || [] };
}

export async function addMembers(
  groupId: string,
  actorId: string,
  newMemberIds: string[],
): Promise<GroupMember[]> {
  const { data: actorMember } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', actorId)
    .single();

  if (!actorMember) throw new Error('Not a group member');
  if (actorMember.role !== 'owner' && actorMember.role !== 'admin') {
    throw new Error('Only owner and admins can add members');
  }

  const { count: currentCount } = await supabase
    .from('group_members')
    .select('*', { count: 'exact', head: true })
    .eq('group_id', groupId);

  const uniqueNewIds = [...new Set(newMemberIds)];
  if ((currentCount || 0) + uniqueNewIds.length > MAX_GROUP_MEMBERS) {
    throw new Error(`Group cannot exceed ${MAX_GROUP_MEMBERS} members`);
  }

  const { data: existingMembers } = await supabase
    .from('group_members')
    .select('user_id')
    .eq('group_id', groupId)
    .in('user_id', uniqueNewIds);

  const alreadyMemberIds = new Set((existingMembers || []).map((m) => m.user_id));
  const trulyNewIds = uniqueNewIds.filter((id) => !alreadyMemberIds.has(id));

  for (const newId of trulyNewIds) {
    const allowed = await canAddToGroup(actorId, newId);
    if (!allowed) {
      throw new Error(`User ${newId} does not allow being added to groups`);
    }
  }

  if (trulyNewIds.length === 0) return [];

  const memberRows = trulyNewIds.map((userId) => ({
    group_id: groupId,
    user_id: userId,
    role: 'member' as const,
  }));

  const { error: gmErr } = await supabase
    .from('group_members')
    .insert(memberRows);

  if (gmErr) throw new Error('Failed to add members');

  const cpRows = trulyNewIds.map((userId) => ({
    chat_id: groupId,
    user_id: userId,
  }));

  await supabase.from('chat_participants').insert(cpRows);

  const actorName = await getActorName(actorId);

  for (const newUserId of trulyNewIds) {
    const targetName = await getActorName(newUserId);
    await createSystemMessage(groupId, `${actorName} added ${targetName}`);
  }

  const { data: updatedMembers } = await supabase
    .from('group_members')
    .select('*')
    .eq('group_id', groupId);

  return updatedMembers || [];
}

export async function removeMember(
  groupId: string,
  actorId: string,
  targetId: string,
): Promise<void> {
  const { data: actorMember } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', actorId)
    .single();

  if (!actorMember) throw new Error('Not a group member');
  if (actorMember.role !== 'owner' && actorMember.role !== 'admin') {
    throw new Error('Only owner and admins can remove members');
  }

  const { data: targetMember } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', targetId)
    .single();

  if (!targetMember) throw new Error('Target is not a group member');
  if (targetMember.role === 'owner') throw new Error('Cannot remove the group owner');

  await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', targetId);

  await supabase
    .from('chat_participants')
    .delete()
    .eq('chat_id', groupId)
    .eq('user_id', targetId);

  const actorName = await getActorName(actorId);
  const targetName = await getActorName(targetId);
  await createSystemMessage(groupId, `${actorName} removed ${targetName}`);
}

export async function promoteToAdmin(
  groupId: string,
  ownerId: string,
  targetId: string,
): Promise<void> {
  const { data: owner } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', ownerId)
    .single();

  if (!owner || owner.role !== 'owner') throw new Error('Only the owner can promote members');

  const { data: target } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', targetId)
    .single();

  if (!target) throw new Error('Target is not a group member');

  await supabase
    .from('group_members')
    .update({ role: 'admin' })
    .eq('group_id', groupId)
    .eq('user_id', targetId);

  const ownerName = await getActorName(ownerId);
  const targetName = await getActorName(targetId);
  await createSystemMessage(groupId, `${ownerName} promoted ${targetName} to admin`);
}

export async function demoteFromAdmin(
  groupId: string,
  ownerId: string,
  targetId: string,
): Promise<void> {
  const { data: owner } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', ownerId)
    .single();

  if (!owner || owner.role !== 'owner') throw new Error('Only the owner can demote admins');

  const { data: target } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', targetId)
    .single();

  if (!target) throw new Error('Target is not a group member');
  if (target.role !== 'admin') throw new Error('Target is not an admin');

  await supabase
    .from('group_members')
    .update({ role: 'member' })
    .eq('group_id', groupId)
    .eq('user_id', targetId);

  const ownerName = await getActorName(ownerId);
  const targetName = await getActorName(targetId);
  await createSystemMessage(groupId, `${ownerName} demoted ${targetName} from admin`);
}

export async function leaveGroup(groupId: string, userId: string): Promise<void> {
  const { data: member } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .single();

  if (!member) throw new Error('Not a group member');

  if (member.role === 'owner') {
    const { data: admins } = await supabase
      .from('group_members')
      .select('*')
      .eq('group_id', groupId)
      .eq('role', 'admin')
      .order('joined_at', { ascending: true });

    if (admins && admins.length > 0) {
      await supabase
        .from('group_members')
        .update({ role: 'owner' })
        .eq('id', admins[0].id);

      await supabase
        .from('groups')
        .update({ owner_id: admins[0].user_id })
        .eq('id', groupId);
    } else {
      const { data: members } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId)
        .neq('user_id', userId)
        .order('joined_at', { ascending: true });

      if (members && members.length > 0) {
        await supabase
          .from('group_members')
          .update({ role: 'owner' })
          .eq('id', members[0].id);

        await supabase
          .from('groups')
          .update({ owner_id: members[0].user_id })
          .eq('id', groupId);
      } else {
        await deleteGroup(groupId, userId);
        return;
      }
    }
  }

  await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId);

  await supabase
    .from('chat_participants')
    .delete()
    .eq('chat_id', groupId)
    .eq('user_id', userId);

  const userName = await getActorName(userId);
  await createSystemMessage(groupId, `${userName} left the group`);
}

export async function deleteGroup(groupId: string, ownerId: string): Promise<void> {
  const { data: group } = await supabase
    .from('groups')
    .select('owner_id')
    .eq('id', groupId)
    .single();

  if (!group) throw new Error('Group not found');
  if (group.owner_id !== ownerId) throw new Error('Only the owner can delete the group');

  const { data: messages } = await supabase
    .from('messages')
    .select('id')
    .eq('chat_id', groupId);

  if (messages && messages.length > 0) {
    const msgIds = messages.map((m) => m.id);

    await supabase
      .from('message_receipts')
      .delete()
      .in('message_id', msgIds);

    await supabase
      .from('message_edits')
      .delete()
      .in('message_id', msgIds);
  }

  await supabase.from('messages').delete().eq('chat_id', groupId);
  await supabase.from('chat_participants').delete().eq('chat_id', groupId);
  await supabase.from('group_members').delete().eq('group_id', groupId);
  await supabase.from('groups').delete().eq('id', groupId);
  await supabase.from('chats').delete().eq('id', groupId);
}

export async function getGroup(groupId: string): Promise<GroupWithMembers | null> {
  const { data: group } = await supabase
    .from('groups')
    .select('*')
    .eq('id', groupId)
    .single();

  if (!group) return null;

  const { data: members } = await supabase
    .from('group_members')
    .select('*, user:user_id(id, name, username, profile_picture, profile_picture_thumbnail)')
    .eq('group_id', groupId);

  return { ...group, members: members || [] };
}

export async function getGroupMembers(groupId: string): Promise<GroupMember[]> {
  const { data } = await supabase
    .from('group_members')
    .select('*')
    .eq('group_id', groupId);

  return data || [];
}

export async function getUserGroups(userId: string): Promise<GroupWithMembers[]> {
  const { data: memberships } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', userId);

  if (!memberships || memberships.length === 0) return [];

  const groupIds = memberships.map((m) => m.group_id);

  const { data: groups } = await supabase
    .from('groups')
    .select('*')
    .in('id', groupIds);

  if (!groups) return [];

  const result: GroupWithMembers[] = [];
  for (const group of groups) {
    const { data: members } = await supabase
      .from('group_members')
      .select('*, user:user_id(id, name, username, profile_picture, profile_picture_thumbnail)')
      .eq('group_id', group.id);
    result.push({ ...group, members: members || [] });
  }

  return result;
}

export async function updateGroupInfo(
  groupId: string,
  actorId: string,
  updates: { name?: string; photo?: string | null; description?: string },
): Promise<Group> {
  const { data: actorMember } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', actorId)
    .single();

  if (!actorMember) throw new Error('Not a group member');
  if (actorMember.role !== 'owner' && actorMember.role !== 'admin') {
    throw new Error('Only owner and admins can update group info');
  }

  const updateData: Record<string, any> = {};
  if (updates.name !== undefined) updateData.name = updates.name;
  if (updates.photo !== undefined) updateData.photo = updates.photo;
  if (updates.description !== undefined) updateData.description = updates.description;

  if (Object.keys(updateData).length === 0) {
    throw new Error('No updates provided');
  }

  const { data: group, error } = await supabase
    .from('groups')
    .update(updateData)
    .eq('id', groupId)
    .select()
    .single();

  if (error || !group) throw new Error('Failed to update group');

  return group;
}
