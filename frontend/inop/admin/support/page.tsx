'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { ArrowLeft, Filter, Search, Send, X } from 'lucide-react';



interface SupportTicket {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high';
  created_at: string;
  updated_at: string;
  user_username: string | null;
  replies: Array<{
    message: string;
    is_admin: boolean;
    admin_name: string | null;
    created_at: string;
  }>;
}

export default function AdminSupportPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyMessage, setReplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showMobileTicket, setShowMobileTicket] = useState(false);

  useEffect(() => {
    checkAuth();
  }, [statusFilter]);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    try {
      // Validate token and get user
      const response = await axios.get(`${getApiUrl()}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Check if user is admin
      if (response.data.role !== 'super_admin' && response.data.role !== 'moderator') {
        alert('Access denied. Admin only.');
        router.push('/dashboard');
        return;
      }

      // Token valid, load data
      fetchTickets();
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/auth/login');
    }
  };

  const fetchTickets = async () => {
    const token = localStorage.getItem('token');
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      const response = await axios.get(`${getApiUrl()}/api/support/admin/tickets`, {
        headers: { Authorization: `Bearer ${token}` },
        params,
      });
      setTickets(response.data);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async () => {
    if (!selectedTicket || !replyMessage.trim()) return;

    const token = localStorage.getItem('token');
    setSubmitting(true);

    try {
      await axios.post(
        `${getApiUrl()}/api/support/admin/tickets/${selectedTicket.id}/reply`,
        { message: replyMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReplyMessage('');
      fetchTickets();
      const response = await axios.get(`${getApiUrl()}/api/support/admin/tickets/${selectedTicket.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedTicket(response.data);
    } catch (error) {
      console.error('Error sending reply:', error);
      alert('Failed to send reply');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    const token = localStorage.getItem('token');

    try {
      await axios.put(
        `${getApiUrl()}/api/support/admin/tickets/${ticketId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchTickets();
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket({ ...selectedTicket, status: newStatus as any });
      }
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#6B7280';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return '#3B82F6';
      case 'in_progress': return '#F59E0B';
      case 'resolved': return '#10B981';
      case 'closed': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const handleSelectTicket = (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setShowMobileTicket(true);
  };

  const handleCloseMobileTicket = () => {
    setShowMobileTicket(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="text-6xl mb-4">⏳</div>
          <div className="text-white text-xl font-semibold">Loading tickets...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Mobile Header */}
      <div className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-xl border-b border-yellow-500/20 lg:hidden">
        <div className="flex items-center justify-between p-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="flex items-center gap-2 text-white/70 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-semibold">Dashboard</span>
          </button>
          <button
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            className="p-2 rounded-xl bg-slate-800/50 border border-yellow-500/20 text-white"
          >
            <Filter className="w-5 h-5" />
          </button>
        </div>
        <div className="px-4 pb-4">
          <h1
            className="text-2xl font-bold"
            style={{
              background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Support Tickets 💬
          </h1>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:block p-8 pb-0">
        <button
          onClick={() => router.push('/dashboard')}
          className="mb-4 text-white/70 hover:text-white transition-colors flex items-center gap-2 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
        <h1
          className="text-4xl md:text-5xl font-bold mb-2"
          style={{
            background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          Support Tickets
        </h1>
        <p className="text-white/70 text-lg">Manage customer support requests</p>
      </div>

      <div className="p-4 lg:p-8 lg:pt-6">
        {/* Mobile Filter Dropdown */}
        {showMobileFilters && (
          <div className="lg:hidden mb-4 bg-slate-800/50 backdrop-blur-xl border border-yellow-500/20 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-bold">Filter by Status</h3>
              <button onClick={() => setShowMobileFilters(false)}>
                <X className="w-5 h-5 text-white/50" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {['all', 'open', 'in_progress', 'resolved', 'closed'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => {
                    setStatusFilter(filter);
                    setShowMobileFilters(false);
                  }}
                  className={`px-4 py-3 rounded-xl font-semibold transition-all ${
                    statusFilter === filter
                      ? 'text-slate-900'
                      : 'bg-slate-700/50 text-white/70'
                  }`}
                  style={
                    statusFilter === filter
                      ? { background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)' }
                      : {}
                  }
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1).replace('_', ' ')}
                  <div className="text-xs mt-1 opacity-80">
                    ({filter === 'all' ? tickets.length : tickets.filter((t) => t.status === filter).length})
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Desktop Filter Tabs */}
        <div className="hidden lg:flex gap-2 mb-6 overflow-x-auto pb-2">
          {['all', 'open', 'in_progress', 'resolved', 'closed'].map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-6 py-3 rounded-xl font-semibold transition-all whitespace-nowrap ${
                statusFilter === filter
                  ? 'text-slate-900 shadow-lg'
                  : 'bg-slate-800/50 text-white/70 hover:bg-slate-800'
              }`}
              style={
                statusFilter === filter
                  ? { background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)' }
                  : {}
              }
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1).replace('_', ' ')}
              <span className="ml-2 font-bold">
                ({filter === 'all' ? tickets.length : tickets.filter((t) => t.status === filter).length})
              </span>
            </button>
          ))}
        </div>

        {/* Mobile: Tickets List Only (Desktop: Grid Layout) */}
        <div className={`${showMobileTicket ? 'hidden lg:grid' : 'block lg:grid'} lg:grid-cols-3 gap-4 lg:gap-6`}>
          {/* Ticket List */}
          <div className="lg:col-span-1 space-y-3">
            {tickets.length === 0 ? (
              <div className="bg-slate-800/50 rounded-2xl p-8 text-center">
                <div className="text-5xl mb-3">📭</div>
                <p className="text-white/50 font-semibold">No tickets found</p>
              </div>
            ) : (
              tickets.map((ticket) => (
                <div
                  key={ticket.id}
                  onClick={() => handleSelectTicket(ticket)}
                  className={`p-4 rounded-2xl cursor-pointer transition-all ${
                    selectedTicket?.id === ticket.id
                      ? 'bg-gradient-to-br from-slate-700/50 to-slate-800/50 border-2 border-yellow-500/50 shadow-lg shadow-yellow-500/20'
                      : 'bg-slate-800/50 border-2 border-transparent hover:border-yellow-500/30 active:scale-98'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2 gap-2">
                    <h3 className="text-white font-bold text-sm line-clamp-2 flex-1">{ticket.subject}</h3>
                    <span
                      className="text-xs px-2 py-1 rounded-full font-semibold shrink-0"
                      style={{
                        backgroundColor: getPriorityColor(ticket.priority) + '20',
                        color: getPriorityColor(ticket.priority),
                      }}
                    >
                      {ticket.priority.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-white/60 text-sm mb-3 truncate">{ticket.name} • {ticket.email}</p>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs px-3 py-1 rounded-full font-semibold"
                      style={{
                        backgroundColor: getStatusColor(ticket.status) + '20',
                        color: getStatusColor(ticket.status),
                      }}
                    >
                      {ticket.status.replace('_', ' ').toUpperCase()}
                    </span>
                    <span className="text-xs text-white/40 shrink-0">
                      {new Date(ticket.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Ticket Details - Desktop */}
          <div className="hidden lg:block lg:col-span-2">
            {selectedTicket ? (
              <TicketDetails
                ticket={selectedTicket}
                onStatusChange={handleStatusChange}
                replyMessage={replyMessage}
                setReplyMessage={setReplyMessage}
                handleReply={handleReply}
                submitting={submitting}
              />
            ) : (
              <div className="bg-slate-800/50 rounded-3xl p-12 text-center h-full flex flex-col items-center justify-center">
                <div className="text-7xl mb-4">💬</div>
                <p className="text-white/50 text-xl font-semibold">Select a ticket to view details</p>
              </div>
            )}
          </div>
        </div>

        {/* Mobile: Ticket Details Overlay */}
        {showMobileTicket && selectedTicket && (
          <div className="lg:hidden fixed inset-0 z-40 bg-slate-950">
            <div className="sticky top-0 bg-slate-900/95 backdrop-blur-xl border-b border-yellow-500/20 p-4 flex items-center gap-3">
              <button onClick={handleCloseMobileTicket} className="text-white">
                <ArrowLeft className="w-6 h-6" />
              </button>
              <h2 className="text-white font-bold truncate flex-1">Ticket Details</h2>
            </div>
            <div className="overflow-y-auto h-[calc(100vh-65px)] p-4">
              <TicketDetails
                ticket={selectedTicket}
                onStatusChange={handleStatusChange}
                replyMessage={replyMessage}
                setReplyMessage={setReplyMessage}
                handleReply={handleReply}
                submitting={submitting}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Ticket Details Component
function TicketDetails({
  ticket,
  onStatusChange,
  replyMessage,
  setReplyMessage,
  handleReply,
  submitting,
}: {
  ticket: SupportTicket;
  onStatusChange: (id: string, status: string) => void;
  replyMessage: string;
  setReplyMessage: (msg: string) => void;
  handleReply: () => void;
  submitting: boolean;
}) {
  return (
    <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur-xl rounded-3xl border-2 border-yellow-500/30 shadow-[0_0_60px_rgba(250,204,21,0.2)] p-4 md:p-6">
      {/* Ticket Header */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl md:text-2xl font-bold text-white mb-1 break-words">{ticket.subject}</h2>
            <p className="text-white/60 text-sm">Ticket #{ticket.id}</p>
          </div>
          <select
            value={ticket.status}
            onChange={(e) => onStatusChange(ticket.id, e.target.value)}
            className="px-4 py-2 bg-slate-950/50 border border-yellow-500/20 rounded-xl text-white text-sm focus:outline-none focus:border-yellow-500/50 shrink-0"
          >
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div className="bg-slate-950/40 border border-yellow-500/10 rounded-xl p-3">
            <p className="text-white/50 text-xs mb-1">From</p>
            <p className="text-white font-semibold text-sm break-words">{ticket.name}</p>
            <p className="text-white/60 text-xs break-all">{ticket.email}</p>
          </div>
          <div className="bg-slate-950/40 border border-yellow-500/10 rounded-xl p-3">
            <p className="text-white/50 text-xs mb-1">Created</p>
            <p className="text-white font-semibold text-sm">
              {new Date(ticket.created_at).toLocaleDateString()}
            </p>
            <p className="text-white/60 text-xs">
              {new Date(ticket.created_at).toLocaleTimeString()}
            </p>
          </div>
        </div>

        <div className="bg-slate-950/40 border border-yellow-500/10 rounded-xl p-4">
          <p className="text-white/50 text-xs mb-2">Original Message</p>
          <p className="text-white text-sm whitespace-pre-wrap break-words">{ticket.message}</p>
        </div>
      </div>

      {/* Replies */}
      {ticket.replies.length > 0 && (
        <div className="mb-6 space-y-3">
          <h3 className="text-white font-bold text-lg mb-3">Conversation</h3>
          {ticket.replies.map((reply, index) => (
            <div
              key={index}
              className={`p-3 md:p-4 rounded-xl ${
                reply.is_admin
                  ? 'bg-blue-500/10 border border-blue-500/30 ml-0 sm:ml-8'
                  : 'bg-slate-950/40 border border-yellow-500/10 mr-0 sm:mr-8'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 mb-2">
                <span className="text-white font-semibold text-sm">
                  {reply.is_admin ? `${reply.admin_name} (Admin)` : ticket.name}
                </span>
                <span className="text-white/40 text-xs">
                  {new Date(reply.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-white/90 text-sm whitespace-pre-wrap break-words">{reply.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Reply Form */}
      <div className="border-t border-white/10 pt-6">
        <h3 className="text-white font-bold mb-3 flex items-center gap-2">
          <Send className="w-5 h-5" />
          Send Reply
        </h3>
        <textarea
          value={replyMessage}
          onChange={(e) => setReplyMessage(e.target.value)}
          placeholder="Type your reply here..."
          rows={4}
          className="w-full px-4 py-3 bg-slate-950/50 border border-yellow-500/20 rounded-xl text-white text-sm placeholder-white/40 focus:outline-none focus:border-yellow-500/50 resize-none mb-3"
        />
        <button
          onClick={handleReply}
          disabled={submitting || !replyMessage.trim()}
          className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-slate-900 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          style={{
            background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
          }}
        >
          {submitting ? '⏳ Sending...' : '📧 Send Reply'}
        </button>
      </div>
    </div>
  );
}
