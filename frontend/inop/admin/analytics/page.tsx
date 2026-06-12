'use client';

import { apiUrl } from '../../../../lib/api';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Users, Activity, DollarSign, Server, Globe, LogIn, ArrowLeft } from 'lucide-react';

interface UserSession {
  username: string;
  email: string;
  role: string;
  last_login: string | null;
  last_activity: string | null;
  last_ip: string | null;
  login_count: number;
  is_online: boolean;
  created_at: string;
}

interface PlatformStats {
  users: {
    total: number;
    online_now: number;
    active_today: number;
    active_week: number;
    by_role: {
      super_admin: number;
      moderator: number;
      operator: number;
    };
  };
  activity: {
    total_logins: number;
    unique_ips: number;
    avg_logins_per_user: number;
  };
  subscriptions: {
    total: number;
    active: number;
    total_revenue: number;
  };
  nodes: {
    total: number;
    active: number;
  };
}

interface TimelineData {
  date: string;
  active_users: number;
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [timeline, setTimeline] = useState<TimelineData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
    const interval = setInterval(fetchAnalytics, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    try {
      // Validate token and get user
      const response = await axios.get(apiUrl('/api/auth/me'), {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Check if user is admin
      if (response.data.role !== 'super_admin' && response.data.role !== 'moderator') {
        alert('Access denied. Admin only.');
        router.push('/dashboard');
        return;
      }

      // Token valid, load data
      fetchAnalytics();
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/auth/login');
    }
  };

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [sessionsRes, statsRes, timelineRes] = await Promise.all([
        axios.get(apiUrl('/api/analytics/admin/user-sessions'), { headers }),
        axios.get(apiUrl('/api/analytics/admin/platform-stats'), { headers }),
        axios.get(apiUrl('/api/analytics/admin/activity-timeline?days=7'), { headers })
      ]);

      setSessions(sessionsRes.data.sessions);
      setStats(statsRes.data);
      setTimeline(timelineRes.data.timeline);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString();
  };

  const formatRelativeTime = (dateStr: string | null) => {
    if (!dateStr) return 'Never';
    const diff = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const roleColors = {
    super_admin: '#fbbf24',
    moderator: '#3b82f6',
    operator: '#10b981'
  };

  const getRoleData = () => {
    if (!stats) return [];
    return [
      { name: 'Super Admin', value: stats.users.by_role.super_admin, color: roleColors.super_admin },
      { name: 'Moderator', value: stats.users.by_role.moderator, color: roleColors.moderator },
      { name: 'Operator', value: stats.users.by_role.operator, color: roleColors.operator }
    ];
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-yellow-500 border-t-transparent"></div>
          <p className="mt-4 text-gray-400">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => router.push('/dashboard')}
          className="mb-4 flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors border border-gray-700 hover:border-yellow-500"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
        <h1 className="text-3xl font-bold text-yellow-500 mb-2">📊 Platform Analytics</h1>
        <p className="text-gray-400">Real-time insights into platform activity and performance</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="mining-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Online Now</p>
                <h3 className="text-3xl font-bold text-green-500 mt-1">{stats.users.online_now}</h3>
                <p className="text-xs text-gray-500 mt-1">of {stats.users.total} users</p>
              </div>
              <Users className="w-12 h-12 text-green-500 opacity-50" />
            </div>
          </div>

          <div className="mining-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Active Today</p>
                <h3 className="text-3xl font-bold text-blue-500 mt-1">{stats.users.active_today}</h3>
                <p className="text-xs text-gray-500 mt-1">last 24 hours</p>
              </div>
              <Activity className="w-12 h-12 text-blue-500 opacity-50" />
            </div>
          </div>

          <div className="mining-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Revenue</p>
                <h3 className="text-3xl font-bold text-yellow-500 mt-1">${stats.subscriptions.total_revenue}</h3>
                <p className="text-xs text-gray-500 mt-1">{stats.subscriptions.active} active subs</p>
              </div>
              <DollarSign className="w-12 h-12 text-yellow-500 opacity-50" />
            </div>
          </div>

          <div className="mining-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Active Nodes</p>
                <h3 className="text-3xl font-bold text-purple-500 mt-1">{stats.nodes.active}</h3>
                <p className="text-xs text-gray-500 mt-1">of {stats.nodes.total} total</p>
              </div>
              <Server className="w-12 h-12 text-purple-500 opacity-50" />
            </div>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Timeline */}
        <div className="mining-card p-6">
          <h2 className="text-xl font-bold text-yellow-500 mb-4">7-Day Activity</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={timeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="date" stroke="#888" tick={{ fontSize: 12 }} />
              <YAxis stroke="#888" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                labelStyle={{ color: '#fbbf24' }}
              />
              <Bar dataKey="active_users" fill="#fbbf24" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Role Distribution */}
        <div className="mining-card p-6">
          <h2 className="text-xl font-bold text-yellow-500 mb-4">User Roles</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={getRoleData()}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.name}: ${entry.value}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {getRoleData().map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Additional Stats Row */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="mining-card p-6">
            <div className="flex items-center gap-3">
              <LogIn className="w-8 h-8 text-blue-500" />
              <div>
                <p className="text-gray-400 text-sm">Total Logins</p>
                <h3 className="text-2xl font-bold text-white">{stats.activity.total_logins.toLocaleString()}</h3>
              </div>
            </div>
          </div>

          <div className="mining-card p-6">
            <div className="flex items-center gap-3">
              <Globe className="w-8 h-8 text-purple-500" />
              <div>
                <p className="text-gray-400 text-sm">Unique IPs</p>
                <h3 className="text-2xl font-bold text-white">{stats.activity.unique_ips}</h3>
              </div>
            </div>
          </div>

          <div className="mining-card p-6">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-green-500" />
              <div>
                <p className="text-gray-400 text-sm">Avg Logins/User</p>
                <h3 className="text-2xl font-bold text-white">{stats.activity.avg_logins_per_user}</h3>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Sessions Table */}
      <div className="mining-card p-6">
        <h2 className="text-xl font-bold text-yellow-500 mb-4">User Sessions</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">User</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Role</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Status</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Last Activity</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">IP Address</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Logins</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.username} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="py-3 px-4">
                    <div>
                      <div className="font-medium text-white">{session.username}</div>
                      <div className="text-sm text-gray-500">{session.email}</div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className="px-2 py-1 rounded text-xs font-medium"
                      style={{
                        backgroundColor: roleColors[session.role as keyof typeof roleColors] + '20',
                        color: roleColors[session.role as keyof typeof roleColors]
                      }}
                    >
                      {session.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${session.is_online ? 'bg-green-500' : 'bg-gray-600'}`}></div>
                      <span className={session.is_online ? 'text-green-500' : 'text-gray-500'}>
                        {session.is_online ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <div className="text-white">{formatRelativeTime(session.last_activity)}</div>
                      <div className="text-xs text-gray-500">{formatDate(session.last_activity)}</div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <code className="text-sm text-blue-400">{session.last_ip || 'N/A'}</code>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-white">{session.login_count.toLocaleString()}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
