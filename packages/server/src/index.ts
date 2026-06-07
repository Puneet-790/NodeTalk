import 'dotenv/config';
import express, { type Response, type NextFunction } from 'express';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@nodetalk/shared';
import { setupSocket } from './socket';
import {
  signUp,
  signIn,
  signInWithGoogle,
  signOut,
  getSession,
  sendPasswordResetEmail,
} from './auth';
import multer from 'multer';
import { requireAuth } from './auth-middleware';
import type { AuthenticatedRequest } from './auth-middleware';
import {
  getProfile,
  updateProfile,
  updateProfilePicture,
  isUsernameAvailable,
} from './profile';
import { getSettings, updateSettings } from './settings';
import { getPrivacySettings, updatePrivacySetting, canSeeProfilePicture } from './privacy';
import {
  searchUsers,
  sendFriendRequest,
  cancelFriendRequest,
  getIncomingRequests,
  getOutgoingRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  getFriends,
  unfriend,
  blockUser,
  unblockUser,
  getBlockedUsers,
  getFriendStatus,
} from './friends';
import {
  getUserChats,
  getMessages,
  markChatAsRead,
  getChatParticipants,
  getOrCreateDirectChat,
  isChatParticipant,
  getPinnedMessage,
} from './messages';
import {
  validateFile,
  uploadFile,
  uploadImage,
  generateSignedUploadUrl,
  getSignedUrl,
  getChatMedia,
} from './media';
import {
  createGroup,
  addMembers,
  removeMember,
  promoteToAdmin,
  demoteFromAdmin,
  leaveGroup,
  deleteGroup,
  getGroup,
  getGroupMembers,
  getUserGroups,
  updateGroupInfo,
} from './groups';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  setNotificationSocket,
} from './notifications';
import {
  searchUsers as searchUsersFts,
  searchMessages as searchMessagesFts,
  searchGlobal as searchGlobalFts,
} from './search';
import {
  getDashboardStats,
  listUsers,
  banUser,
  suspendUser,
  reactivateUser,
  getReports,
  resolveReport,
  dismissReport,
  getServerHealth,
  getStorageUsage,
  getMessageEdits as getMessageEditsAdmin,
} from './admin';
import { supabase } from './supabase';

const upload = multer({ storage: multer.memoryStorage() });

const app = express();
const server = http.createServer(app);

const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth routes
app.post('/auth/signup', async (req, res) => {
  const { email, password, name } = req.body;
  const result = await signUp(email, password, name);
  res.json(result);
});

app.post('/auth/signin', async (req, res) => {
  const { email, password } = req.body;
  const result = await signIn(email, password);
  res.json(result);
});

app.post('/auth/google', async (_req, res) => {
  const result = await signInWithGoogle();
  res.json(result);
});

app.post('/auth/signout', async (_req, res) => {
  await signOut();
  res.json({ success: true });
});

app.get('/auth/session', async (_req, res) => {
  const result = await getSession();
  res.json(result);
});

app.post('/auth/reset-password', async (req, res) => {
  const { email } = req.body;
  await sendPasswordResetEmail(email);
  res.json({ success: true });
});

// Settings routes
app.get('/api/settings', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const settings = await getSettings(req.userId!);
    res.json(settings);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch settings' });
  }
});

app.put('/api/settings', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { theme, notification_sound } = req.body;
    const settings = await updateSettings(req.userId!, { theme, notification_sound });
    res.json(settings);
  } catch (error) {
    res.status(400).json({ error: 'Failed to update settings' });
  }
});

// Privacy routes
app.get('/api/privacy', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const settings = await getPrivacySettings(req.userId!);
    res.json(settings);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch privacy settings' });
  }
});

app.put('/api/privacy', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { key, value } = req.body;
    if (!key || !value) {
      res.status(400).json({ error: 'key and value are required' });
      return;
    }
    await updatePrivacySetting(req.userId!, key, value);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: 'Failed to update privacy setting' });
  }
});

// Profile routes
app.get('/api/profile/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.params.userId as string;
    const profile = await getProfile(userId);
    const canSee = await canSeeProfilePicture(req.userId!, userId);
    res.json({ ...profile, profile_picture: canSee ? profile.profile_picture : null, profile_picture_thumbnail: canSee ? profile.profile_picture_thumbnail : null });
  } catch (error) {
    res.status(404).json({ error: 'Profile not found' });
  }
});

app.put('/api/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, username, bio } = req.body;

    if (username) {
      const current = await getProfile(req.userId!);
      if (username !== current.username) {
        const available = await isUsernameAvailable(username);
        if (!available) {
          res.status(409).json({ error: 'Username is already taken' });
          return;
        }
      }
    }

    const profile = await updateProfile(req.userId!, { name, username, bio });
    res.json(profile);
  } catch (error) {
    res.status(400).json({ error: 'Failed to update profile' });
  }
});

app.post(
  '/api/profile/picture',
  requireAuth,
  upload.single('picture'),
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file provided' });
        return;
      }
      const profile = await updateProfilePicture(req.userId!, req.file);
      res.json(profile);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to upload picture' });
    }
  },
);

app.get('/api/profile/username-check', async (req, res) => {
  try {
    const username = req.query.username as string;
    if (!username) {
      res.status(400).json({ error: 'Username query parameter required' });
      return;
    }
    const available = await isUsernameAvailable(username);
    res.json({ username, available });
  } catch (error) {
    res.status(400).json({ error: 'Failed to check username' });
  }
});

// Friend routes
app.get('/api/users/search', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const q = req.query.q as string;
    if (!q || q.length < 1) {
      res.json([]);
      return;
    }
    const users = await searchUsers(q, req.userId!);
    res.json(users);
  } catch (error) {
    res.status(400).json({ error: 'Search failed' });
  }
});

app.post('/api/friends/request', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { receiverId } = req.body;
    const request = await sendFriendRequest(req.userId!, receiverId);
    res.status(201).json(request);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to send friend request' });
  }
});

app.delete('/api/friends/request/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await cancelFriendRequest(req.params.id as string, req.userId!);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to cancel friend request' });
  }
});

app.get('/api/friends/requests/incoming', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const requests = await getIncomingRequests(req.userId!);
    res.json(requests);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch incoming requests' });
  }
});

app.get('/api/friends/requests/outgoing', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const requests = await getOutgoingRequests(req.userId!);
    res.json(requests);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch outgoing requests' });
  }
});

app.post('/api/friends/accept/:requestId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await acceptFriendRequest(req.params.requestId as string, req.userId!);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to accept friend request' });
  }
});

app.post('/api/friends/reject/:requestId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await rejectFriendRequest(req.params.requestId as string, req.userId!);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to reject friend request' });
  }
});

app.get('/api/friends', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const friends = await getFriends(req.userId!);
    res.json(friends);
  } catch (error: any) {
    console.error('GET /api/friends error:', error?.message || error);
    res.status(400).json({ error: error?.message || 'Failed to fetch friends' });
  }
});

app.delete('/api/friends/:friendId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await unfriend(req.userId!, req.params.friendId as string);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to unfriend' });
  }
});

app.post('/api/friends/block', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { blockedId } = req.body;
    const result = await blockUser(req.userId!, blockedId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to block user' });
  }
});

app.delete('/api/friends/block/:blockedId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await unblockUser(req.userId!, req.params.blockedId as string);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to unblock user' });
  }
});

app.get('/api/friends/blocked', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const blocked = await getBlockedUsers(req.userId!);
    res.json(blocked);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch blocked users' });
  }
});

app.get('/api/friends/status/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const status = await getFriendStatus(req.userId!, req.params.userId as string);
    res.json({ status });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get friend status' });
  }
});

// Message routes
app.get('/api/chats', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const chats = await getUserChats(req.userId!);
    res.json(chats);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch chats' });
  }
});

app.get('/api/chats/:chatId/messages', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const chatId = req.params.chatId as string;
    const before = req.query.before as string | undefined;
    const limit = parseInt(req.query.limit as string || '50', 10);

    const participant = await isChatParticipant(req.userId!, chatId);
    if (!participant) {
      res.status(403).json({ error: 'Not a participant' });
      return;
    }

    const messages = await getMessages(chatId, req.userId!, before, Math.min(limit, 100));
    res.json(messages);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch messages' });
  }
});

app.post('/api/chats/:chatId/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const chatId = req.params.chatId as string;
    await markChatAsRead(chatId, req.userId!);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: 'Failed to mark as read' });
  }
});

app.get('/api/chats/:chatId/participants', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const participants = await getChatParticipants(req.params.chatId as string);
    res.json(participants);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch participants' });
  }
});

app.get('/api/chats/:chatId/pinned', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const chatId = req.params.chatId as string;
    const participant = await isChatParticipant(req.userId!, chatId);
    if (!participant) {
      res.status(403).json({ error: 'Not a participant' });
      return;
    }
    const pinned = await getPinnedMessage(chatId);
    res.json(pinned);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch pinned message' });
  }
});

app.post('/api/chats/direct/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const otherUserId = req.params.userId as string;
    if (otherUserId === req.userId) {
      res.status(400).json({ error: 'Cannot create chat with yourself' });
      return;
    }
    const chatId = await getOrCreateDirectChat(req.userId!, otherUserId);
    res.json({ chat_id: chatId });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get or create chat' });
  }
});

// Media routes
app.post('/api/media/upload', requireAuth, upload.single('file'), async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }

    const validation = validateFile(req.file.mimetype, req.file.size);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const bucket = (req.body.bucket as string) || 'chat-media';
    const ext = req.file.originalname.split('.').pop() || req.file.mimetype.split('/')[1];
    const path = `${req.userId}/${Date.now()}.${ext}`;

    let result: { url: string; thumbnailUrl?: string };

    if (validation.mediaType === 'image') {
      result = await uploadImage(bucket, path, req.file.buffer, req.file.mimetype);
    } else {
      const url = await uploadFile(bucket, path, req.file.buffer, req.file.mimetype);
      result = { url };
    }

    res.json({ url: result.url, thumbnailUrl: result.thumbnailUrl || null, mediaType: validation.mediaType });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Upload failed' });
  }
});

app.post('/api/media/signed-upload-url', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { bucket, path } = req.body;
    if (!bucket || !path) {
      res.status(400).json({ error: 'bucket and path are required' });
      return;
    }
    const result = await generateSignedUploadUrl(bucket, path);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to generate signed URL' });
  }
});

app.get('/api/media/signed-url', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const bucket = req.query.bucket as string;
    const path = req.query.path as string;
    if (!bucket || !path) {
      res.status(400).json({ error: 'bucket and path query parameters are required' });
      return;
    }
    const signedUrl = await getSignedUrl(bucket, path);
    res.json({ signedUrl });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to generate signed URL' });
  }
});

app.get('/api/chats/:chatId/media', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const chatId = req.params.chatId as string;
    const type = req.query.type as string | undefined;

    const participant = await isChatParticipant(req.userId!, chatId);
    if (!participant) {
      res.status(403).json({ error: 'Not a participant' });
      return;
    }

    const media = await getChatMedia(chatId, type);
    res.json(media);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to fetch media' });
  }
});

// Group routes
app.post('/api/groups', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, photo, description, memberIds } = req.body;
    const group = await createGroup(req.userId!, name, photo, description, memberIds || []);

    io.to(`chat:${group.id}`).emit('group:member-added', {
      group_id: group.id,
      chat_id: group.id,
      members: (group.members || []).map((m: any) => ({
        id: m.user_id,
        name: '',
        username: '',
        profile_picture: null,
        profile_picture_thumbnail: null,
      })),
    });

    res.status(201).json(group);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to create group' });
  }
});

app.get('/api/groups', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const groups = await getUserGroups(req.userId!);
    res.json(groups);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch groups' });
  }
});

app.get('/api/groups/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const group = await getGroup(req.params.id as string);
    if (!group) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    const isMember = group.members.some((m) => m.user_id === req.userId);
    if (!isMember) {
      res.status(403).json({ error: 'Not a group member' });
      return;
    }
    res.json(group);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch group' });
  }
});

app.put('/api/groups/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, photo, description } = req.body;
    const gid = req.params.id as string;
    const group = await updateGroupInfo(gid, req.userId!, { name, photo, description });

    io.to(`chat:${group.id}`).emit('group:updated', {
      group_id: group.id,
      chat_id: group.id,
      group: {
        id: group.id,
        name: group.name,
        photo: group.photo,
        description: group.description,
      },
    });

    res.json(group);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to update group' });
  }
});

app.post('/api/groups/:id/members', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { memberIds } = req.body;
    const members = await addMembers(req.params.id as string, req.userId!, memberIds || []);

    const gid = req.params.id as string;
    io.to(`chat:${gid}`).emit('group:member-added', {
      group_id: gid,
      chat_id: gid,
      members: [],
    });

    res.json(members);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to add members' });
  }
});

app.delete('/api/groups/:id/members/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const gid = req.params.id as string;
    await removeMember(gid, req.userId!, req.params.userId as string);

    io.to(`chat:${gid}`).emit('group:member-removed', {
      group_id: gid,
      chat_id: gid,
      user_id: req.params.userId as string,
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to remove member' });
  }
});

app.post('/api/groups/:id/promote/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const gid = req.params.id as string;
    await promoteToAdmin(gid, req.userId!, req.params.userId as string);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to promote member' });
  }
});

app.post('/api/groups/:id/demote/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const gid = req.params.id as string;
    await demoteFromAdmin(gid, req.userId!, req.params.userId as string);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to demote member' });
  }
});

app.post('/api/groups/:id/leave', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const gid = req.params.id as string;
    await leaveGroup(gid, req.userId!);

    io.to(`chat:${gid}`).emit('group:member-removed', {
      group_id: gid,
      chat_id: gid,
      user_id: req.userId!,
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to leave group' });
  }
});

app.delete('/api/groups/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const gid = req.params.id as string;
    await deleteGroup(gid, req.userId!);

    io.to(`chat:${gid}`).emit('group:deleted', {
      group_id: gid,
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to delete group' });
  }
});

// Notification routes
app.get('/api/notifications', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '20', 10);
    const notifications = await getNotifications(req.userId!, page, Math.min(limit, 50));
    res.json(notifications);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch notifications' });
  }
});

app.get('/api/notifications/unread-count', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const count = await getUnreadCount(req.userId!);
    res.json({ count });
  } catch (error) {
    res.status(400).json({ error: 'Failed to get unread count' });
  }
});

app.post('/api/notifications/:id/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await markAsRead(req.params.id as string);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: 'Failed to mark notification as read' });
  }
});

app.post('/api/notifications/read-all', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await markAllAsRead(req.userId!);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: 'Failed to mark all as read' });
  }
});

// Search routes
app.get('/api/search', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const q = req.query.q as string;
    if (!q || q.length < 1) {
      res.json({ users: [], messages: [], groups: [], media: [] });
      return;
    }
    const results = await searchGlobalFts(q, req.userId!);
    res.json(results);
  } catch (error) {
    res.status(400).json({ error: 'Search failed' });
  }
});

app.get('/api/search/users', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const q = req.query.q as string;
    if (!q || q.length < 1) {
      res.json([]);
      return;
    }
    const users = await searchUsersFts(q, req.userId!);
    res.json(users);
  } catch (error) {
    res.status(400).json({ error: 'Search failed' });
  }
});

app.get('/api/chats/:chatId/search', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const chatId = req.params.chatId as string;
    const q = req.query.q as string;
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;

    if (!q || q.length < 1) {
      res.json([]);
      return;
    }

    const participant = await isChatParticipant(req.userId!, chatId);
    if (!participant) {
      res.status(403).json({ error: 'Not a participant' });
      return;
    }

    const messages = await searchMessagesFts(chatId, q, from, to);
    res.json(messages);
  } catch (error) {
    res.status(400).json({ error: 'Search failed' });
  }
});

// Admin middleware
async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  if (!req.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('is_admin, status')
    .eq('id', req.userId)
    .single();

  if (error || !user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  if (!user.is_admin) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  next();
}

// Admin routes
app.get('/api/admin/dashboard', requireAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await getDashboardStats();
    res.json(stats);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to fetch dashboard stats' });
  }
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '20', 10);
    const search = req.query.search as string | undefined;
    const result = await listUsers(page, Math.min(limit, 100), search);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to list users' });
  }
});

app.post('/api/admin/users/:id/ban', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await banUser(req.params.id as string);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to ban user' });
  }
});

app.post('/api/admin/users/:id/suspend', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { durationHours } = req.body;
    await suspendUser(req.params.id as string, durationHours || 24);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to suspend user' });
  }
});

app.post('/api/admin/users/:id/reactivate', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await reactivateUser(req.params.id as string);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to reactivate user' });
  }
});

app.get('/api/admin/reports', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '20', 10);
    const result = await getReports(page, Math.min(limit, 100));
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to fetch reports' });
  }
});

app.post('/api/admin/reports/:id/resolve', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await resolveReport(req.params.id as string);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to resolve report' });
  }
});

app.post('/api/admin/reports/:id/dismiss', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await dismissReport(req.params.id as string);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to dismiss report' });
  }
});

app.post('/api/admin/reports/:id/ban-user', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const reportId = req.params.id as string;

    const { data: report, error: fetchErr } = await supabase
      .from('reports')
      .select('reported_user_id')
      .eq('id', reportId)
      .single();

    if (fetchErr || !report) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }

    await banUser(report.reported_user_id);
    await resolveReport(reportId);

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to ban user from report' });
  }
});

app.get('/api/admin/health', requireAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const health = getServerHealth();
    res.json(health);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to get server health' });
  }
});

app.get('/api/admin/storage', requireAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const usage = await getStorageUsage();
    res.json(usage);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to get storage usage' });
  }
});

app.get('/api/admin/messages/:id/edits', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const edits = await getMessageEditsAdmin(req.params.id as string);
    res.json(edits);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to fetch message edits' });
  }
});

setNotificationSocket(io);
setupSocket(io);

const PORT = parseInt(process.env.PORT || '4000', 10);
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
