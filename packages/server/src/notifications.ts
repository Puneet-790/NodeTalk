import { supabase } from './supabase';
import type { Notification } from '@nodetalk/shared';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@nodetalk/shared';

let io: Server<ClientToServerEvents, ServerToClientEvents> | null = null;

export function setNotificationSocket(socketIO: Server<ClientToServerEvents, ServerToClientEvents>) {
  io = socketIO;
}

export async function createNotification(
  userId: string,
  type: string,
  message: string,
  data?: Record<string, unknown>,
): Promise<Notification> {
  const { data: notification, error } = await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      type,
      message,
      data: data || {},
      is_read: false,
    })
    .select()
    .single();

  if (error) throw error;

  if (io) {
    io.to(`user:${userId}`).emit('notification:new', {
      notification_id: notification.id,
      type: notification.type,
      message: notification.message,
      data: notification.data as Record<string, unknown>,
    });
  }

  return notification;
}

export async function markAsRead(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  if (error) throw error;
}

export async function markAllAsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) throw error;
}

export async function getNotifications(
  userId: string,
  page: number = 1,
  limit: number = 20,
): Promise<Notification[]> {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw error;
  return data || [];
}

export async function getUnreadCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) throw error;
  return count || 0;
}
