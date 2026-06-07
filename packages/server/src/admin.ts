import { supabase } from './supabase';
import os from 'os';

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  messagesSent: number;
  groupsCreated: number;
}

export interface PaginatedUsers {
  users: any[];
  total: number;
}

export interface PaginatedReports {
  reports: any[];
  total: number;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const { count: totalUsers } = await supabase
    .from('users')
    .select('id', { count: 'exact', head: true });

  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count: activeUsers } = await supabase
    .from('users')
    .select('id', { count: 'exact', head: true })
    .gte('last_seen', yesterday);

  const { count: messagesSent } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true });

  const { count: groupsCreated } = await supabase
    .from('groups')
    .select('id', { count: 'exact', head: true });

  return {
    totalUsers: totalUsers || 0,
    activeUsers: activeUsers || 0,
    messagesSent: messagesSent || 0,
    groupsCreated: groupsCreated || 0,
  };
}

export async function listUsers(
  page: number = 1,
  limit: number = 20,
  search?: string,
): Promise<PaginatedUsers> {
  let baseQuery = supabase.from('users').select('*', { count: 'exact' });

  if (search) {
    baseQuery = baseQuery.or(
      `name.ilike.%${search}%,username.ilike.%${search}%,email.ilike.%${search}%`,
    );
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, count, error } = await baseQuery
    .range(from, to)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return {
    users: data || [],
    total: count || 0,
  };
}

export async function banUser(userId: string): Promise<void> {
  const { error } = await supabase
    .from('users')
    .update({
      status: 'banned',
      banned_at: new Date().toISOString(),
      suspended_until: null,
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);
}

export async function suspendUser(userId: string, durationHours: number): Promise<void> {
  const suspendedUntil = new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString();

  const { error } = await supabase
    .from('users')
    .update({
      status: 'suspended',
      suspended_until: suspendedUntil,
      banned_at: null,
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);
}

export async function reactivateUser(userId: string): Promise<void> {
  const { error } = await supabase
    .from('users')
    .update({
      status: 'active',
      banned_at: null,
      suspended_until: null,
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);
}

export async function getReports(
  page: number = 1,
  limit: number = 20,
): Promise<PaginatedReports> {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, count, error } = await supabase
    .from('reports')
    .select(
      `*,
      reporter:reporter_id(id, name, username, email, profile_picture),
      reported:reported_user_id(id, name, username, email, profile_picture)`,
      { count: 'exact' },
    )
    .range(from, to)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return {
    reports: data || [],
    total: count || 0,
  };
}

export async function resolveReport(reportId: string): Promise<void> {
  const { error } = await supabase
    .from('reports')
    .update({ status: 'resolved' })
    .eq('id', reportId);

  if (error) throw new Error(error.message);
}

export async function dismissReport(reportId: string): Promise<void> {
  const { error } = await supabase
    .from('reports')
    .update({ status: 'dismissed' })
    .eq('id', reportId);

  if (error) throw new Error(error.message);
}

export interface ServerHealth {
  cpu: number;
  memory: number;
  uptime: number;
}

export interface StorageUsage {
  buckets: { name: string; size: number }[];
  totalBytes: number;
}

export function getServerHealth(): ServerHealth {
  const cpus = os.cpus();
  const totalCpu = cpus.reduce((acc, cpu) => {
    const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
    const idle = cpu.times.idle;
    return acc + (1 - idle / total);
  }, 0);
  const cpu = Math.round((totalCpu / cpus.length) * 100);

  const memory = Math.round((1 - os.freemem() / os.totalmem()) * 100);

  return {
    cpu,
    memory,
    uptime: Math.floor(process.uptime()),
  };
}

export async function getStorageUsage(): Promise<StorageUsage> {
  const { data: buckets } = await supabase.storage.listBuckets();

  if (!buckets) {
    return { buckets: [], totalBytes: 0 };
  }

  const bucketSizes = await Promise.all(
    buckets.map(async (bucket) => {
      try {
        const { data: files, error } = await supabase.storage
          .from(bucket.name)
          .list('', { limit: 1000 });

        if (error || !files) return { name: bucket.name, size: 0 };

        const sizes = files
          .filter((f: any) => f.metadata?.size)
          .reduce((acc: number, f: any) => acc + (f.metadata.size || 0), 0);

        return { name: bucket.name, size: sizes };
      } catch {
        return { name: bucket.name, size: 0 };
      }
    }),
  );

  const totalBytes = bucketSizes.reduce((acc, b) => acc + b.size, 0);

  return { buckets: bucketSizes, totalBytes };
}

export { getMessageEdits } from './messages';
