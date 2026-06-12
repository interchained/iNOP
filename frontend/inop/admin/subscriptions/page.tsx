'use client';

import { apiUrl} from '../../../../lib/api';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import AnimatedCard from '../../../components/AnimatedCard';
import AnimatedBackground from '../../../components/AnimatedBackground';
import LoadingScreen from '../../../components/LoadingScreen';
import Footer from '../../../components/Footer';

export default function AdminSubscriptionsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [tiers, setTiers] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<{[key: string]: any}>({});
  const [processingInvoice, setProcessingInvoice] = useState<string | null>(null);
  const [generatingLink, setGeneratingLink] = useState<string | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState<string | null>(null);
  const [showTierModal, setShowTierModal] = useState(false);
  const [editingTier, setEditingTier] = useState<any>(null);
  const [tierForm, setTierForm] = useState({
    name: '',
    duration_days: 30,
    price_usd: 0,
    points_boost_percentage: 5,
    daily_airdrop_amount: 100,
    max_nodes: 5,
    managed_nodes_limit: 0,
    benefits: ''
  });
  const [sendingEmail, setSendingEmail] = useState<string | null>(null);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastHTML, setBroadcastHTML] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const router = useRouter();

  

  useEffect(() => {
    checkAuth();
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

      setUser(response.data);
      loadData(token);

      const interval = setInterval(() => {
        loadData(token);
      }, 15000);

      return () => clearInterval(interval);
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/auth/login');
    }
  };

  const loadData = async (token: string) => {
    try {
      const [invoicesRes, tiersRes] = await Promise.all([
        axios.get(apiUrl('/api/subscriptions/admin/invoices'), {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(apiUrl('/api/subscriptions/admin/tiers'), {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      
      const invoicesList = invoicesRes.data.invoices || [];
      setInvoices(invoicesList);
      setTiers(tiersRes.data.tiers || []);
      
      // Load subscription status for each unique user
      const uniqueUsernames = [...new Set(invoicesList.map((inv: any) => inv.username))];
      const subsMap: {[key: string]: any} = {};
      
      await Promise.all(
        uniqueUsernames.map(async (username: string) => {
          try {
            const subRes = await axios.get(apiUrl(`/api/subscriptions/admin/user/${username}/subscription`), {
              headers: { Authorization: `Bearer ${token}` }
            });
            subsMap[username as string] = subRes.data.subscription;
          } catch (err) {
            subsMap[username as string] = null;
          }
        })
      );
      
      setSubscriptions(subsMap);
    } catch (err) {
      console.error('Failed to load subscription data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkPaid = async (invoiceId: string) => {
    const token = localStorage.getItem('token');
    if (!confirm('Manually activate subscription for this invoice?\n\nThis will:\n• Mark invoice as paid\n• Activate the subscription\n• Grant benefits (IGP boost, daily airdrop)')) return;

    setProcessingInvoice(invoiceId);
    try {
      await axios.post(
        apiUrl(`/api/subscriptions/admin/invoices/${invoiceId}/activate`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('✅ Subscription activated successfully!');
      loadData(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to activate subscription');
    } finally {
      setProcessingInvoice(null);
    }
  };

  const handleGeneratePaymentLink = async (invoiceId: string) => {
    const token = localStorage.getItem('token');
    
    setGeneratingLink(invoiceId);
    try {
      const response = await axios.post(
        apiUrl(`/api/subscriptions/admin/invoices/${invoiceId}/generate-payment-link`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Payment link generated successfully! User can now pay via NowPayments.');
      loadData(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to generate payment link. Check NowPayments API configuration.');
    } finally {
      setGeneratingLink(null);
    }
  };

  const handleVerifyPayment = async (invoiceId: string) => {
    const token = localStorage.getItem('token');
    
    setVerifyingPayment(invoiceId);
    try {
      const response = await axios.post(
        apiUrl(`/api/subscriptions/admin/invoices/${invoiceId}/check-payment`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const data = response.data;
      
      if (data.subscription_activated) {
        alert(`✅ ${data.message}\n\nPayment Status: ${data.payment_status}\nSubscription: ACTIVATED`);
      } else {
        alert(`Payment Status: ${data.payment_status}\n\n${data.message}`);
      }
      
      loadData(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to verify payment status with NowPayments');
    } finally {
      setVerifyingPayment(null);
    }
  };

  const handleOpenTierModal = (tier?: any) => {
    if (tier) {
      setEditingTier(tier);
      setTierForm({
        name: tier.name,
        duration_days: tier.duration_days,
        price_usd: tier.price_usd,
        points_boost_percentage: tier.points_boost_percentage,
        daily_airdrop_amount: tier.daily_airdrop_amount,
        max_nodes: tier.max_nodes || 5,
        managed_nodes_limit: tier.managed_nodes_limit || 0,
        benefits: tier.benefits || ''
      });
    } else {
      setEditingTier(null);
      setTierForm({
        name: '',
        duration_days: 30,
        price_usd: 0,
        points_boost_percentage: 5,
        daily_airdrop_amount: 100,
        max_nodes: 5,
        managed_nodes_limit: 0,
        benefits: ''
      });
    }
    setShowTierModal(true);
  };

  const handleSaveTier = async () => {
    const token = localStorage.getItem('token');
    
    if (!tierForm.name || tierForm.price_usd <= 0) {
      alert('Please fill in all fields with valid values');
      return;
    }

    try {
      if (editingTier) {
        await axios.put(
          apiUrl(`/api/subscriptions/admin/tiers/${editingTier.id}`),
          tierForm,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert('Tier updated successfully!');
      } else {
        await axios.post(
          apiUrl('/api/subscriptions/admin/tiers'),
          tierForm,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert('Tier created successfully!');
      }
      setShowTierModal(false);
      loadData(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to save tier');
    }
  };

  const handleSendWelcomeEmail = async (username: string) => {
    const token = localStorage.getItem('token');
    if (!confirm(`Send welcome/activation email to ${username}?`)) return;

    setSendingEmail(username);
    try {
      const response = await axios.post(
        apiUrl(`/api/subscriptions/admin/send-welcome-email/${username}`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`✅ ${response.data.message}`);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to send welcome email');
    } finally {
      setSendingEmail(null);
    }
  };

  const handleSendBroadcast = async () => {
    const token = localStorage.getItem('token');
    
    if (!broadcastSubject.trim() || !broadcastHTML.trim()) {
      alert('Please fill in both subject and HTML content');
      return;
    }

    if (!confirm('Send this email to ALL active subscribers?\n\nThis action cannot be undone.')) return;

    setSendingBroadcast(true);
    try {
      const response = await axios.post(
        apiUrl('/api/subscriptions/admin/broadcast-email'),
        {
          subject: broadcastSubject,
          html_message: broadcastHTML
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      alert(`✅ ${response.data.message}\n\nSent: ${response.data.sent}\nFailed: ${response.data.failed}`);
      setShowBroadcastModal(false);
      setBroadcastSubject('');
      setBroadcastHTML('');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to send broadcast');
    } finally {
      setSendingBroadcast(false);
    }
  };

  const handleDeleteTier = async (tierId: string) => {
    const token = localStorage.getItem('token');
    if (!confirm('Are you sure you want to delete this tier? This cannot be undone.')) return;

    try {
      await axios.delete(
        apiUrl(`/api/subscriptions/admin/tiers/${tierId}`),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Tier deleted successfully!');
      loadData(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete tier');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/auth/login');
  };

  if (loading) {
    return <LoadingScreen onDismiss={() => setLoading(false)} />;
  }

  const pendingInvoices = invoices.filter(inv => 
    (inv.status === 'pending' || inv.status === 'awaiting_payment') &&
    (inv.payment_status !== 'finished' && inv.payment_status !== 'confirmed')
  );
  const finishedInvoices = invoices.filter(inv => 
    (inv.payment_status === 'finished' || inv.payment_status === 'confirmed') &&
    inv.status !== 'paid'
  );
  const paidInvoices = invoices.filter(inv => inv.status === 'paid');

  return (
    <div className="min-h-screen relative overflow-hidden">
      <AnimatedBackground />
      
      <div className="relative z-10 min-h-screen flex flex-col">
        <header className="binance-header">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/dashboard')}
                className="mining-btn px-4 py-2 text-sm sm:text-base"
              >
                ← Dashboard
              </button>
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold">Subscription Management</h1>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <span className="text-yellow-500 font-bold text-sm sm:text-base">{user?.username}</span>
              <button
                onClick={handleLogout}
                className="mining-btn-secondary px-3 sm:px-4 py-2 text-sm sm:text-base"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {/* Broadcast Email Section - Super Admin Only */}
          {user?.role === 'super_admin' && (
            <AnimatedCard delay={0.05} direction="up" className="mining-card mb-6">
              <div className="binance-card-header">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold">📧 Broadcast Email to Subscribers</h2>
                  <p className="text-xs sm:text-sm text-gray-400 mt-1">
                    Send custom HTML emails to all active subscribers
                  </p>
                </div>
              </div>
              <div className="p-4 sm:p-6">
                <button
                  onClick={() => setShowBroadcastModal(!showBroadcastModal)}
                  className="mining-btn px-6 py-3 w-full sm:w-auto"
                >
                  {showBroadcastModal ? '− Hide Editor' : '+ Compose Broadcast Email'}
                </button>

                {showBroadcastModal && (
                  <div className="mt-6 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Email Subject
                      </label>
                      <input
                        type="text"
                        value={broadcastSubject}
                        onChange={(e) => setBroadcastSubject(e.target.value)}
                        placeholder="e.g., Important Update for Node Operators"
                        className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:border-yellow-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        HTML Content
                      </label>
                      <textarea
                        value={broadcastHTML}
                        onChange={(e) => setBroadcastHTML(e.target.value)}
                        placeholder="Paste your HTML email template here..."
                        rows={12}
                        className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white font-mono text-sm focus:border-yellow-500 focus:outline-none resize-y"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        💡 Tip: You can use the subscription activation email template as a base and customize it
                      </p>
                    </div>

                    <div className="bg-yellow-500 bg-opacity-10 border border-yellow-500 rounded-lg p-4">
                      <p className="text-yellow-500 text-sm font-semibold mb-2">⚠️ Warning</p>
                      <p className="text-gray-300 text-sm">
                        This will send the email to <strong>ALL active subscribers</strong>. Make sure your HTML and subject are correct before sending. This action cannot be undone.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={handleSendBroadcast}
                        disabled={sendingBroadcast || !broadcastSubject.trim() || !broadcastHTML.trim()}
                        className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-700 disabled:to-gray-800 text-white rounded-lg font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {sendingBroadcast ? '⏳ Sending...' : '📨 Send to All Subscribers'}
                      </button>
                      <button
                        onClick={() => {
                          setShowBroadcastModal(false);
                          setBroadcastSubject('');
                          setBroadcastHTML('');
                        }}
                        className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </AnimatedCard>
          )}

          <AnimatedCard delay={0.1} direction="up" className="mining-card mb-6">
            <div className="binance-card-header flex justify-between items-start sm:items-center flex-wrap gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold">💎 Subscription Tiers</h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">
                  NowPayments integration • BTC, ETH, USDT, LTC
                </p>
              </div>
              {user?.role === 'super_admin' && (
                <button
                  onClick={() => handleOpenTierModal()}
                  className="mining-btn px-4 py-2 text-sm sm:text-base w-full sm:w-auto"
                >
                  + Create Tier
                </button>
              )}
            </div>
            <div className="p-4 sm:p-6">
              {tiers.length === 0 ? (
                <div className="text-center py-8 sm:py-12">
                  <span className="text-5xl mb-4 block">💎</span>
                  <p className="text-gray-400 mb-4 text-sm">No subscription tiers configured</p>
                  {user?.role === 'super_admin' && (
                    <button
                      onClick={() => handleOpenTierModal()}
                      className="mining-btn px-6 py-2"
                    >
                      Create First Tier
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {tiers.map((tier: any) => (
                    <div key={tier.id} className="node-card p-4 sm:p-6">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-bold text-base sm:text-lg text-yellow-500">{tier.name}</h3>
                        <span className={`text-xs px-2 py-1 rounded ${tier.is_active ? 'bg-green-500 bg-opacity-20 text-green-500' : 'bg-red-500 bg-opacity-20 text-red-500'}`}>
                          {tier.is_active ? '✅ Active' : '❌ Inactive'}
                        </span>
                      </div>
                      <div className="space-y-2 text-xs sm:text-sm mb-4">
                        <p className="text-gray-300">
                          <span className="text-gray-400">Duration:</span> <span className="font-semibold">{tier.duration_days} days</span>
                        </p>
                        <p className="text-gray-300">
                          <span className="text-gray-400">Price:</span> <span className="font-semibold text-green-500">${tier.price_usd}</span>
                        </p>
                        <p className="text-gray-300">
                          <span className="text-gray-400">IGP Boost:</span> <span className="font-semibold text-yellow-500">+{tier.points_boost_percentage}%</span>
                        </p>
                        <p className="text-gray-300">
                          <span className="text-gray-400">Daily Airdrop:</span> <span className="font-semibold text-blue-500">{tier.daily_airdrop_amount} ITC</span>
                        </p>
                        <p className="text-gray-300">
                          <span className="text-gray-400">Max Nodes:</span> <span className="font-semibold text-purple-500">{tier.max_nodes || 5} nodes</span>
                        </p>
                      </div>
                      {user?.role === 'super_admin' && (
                        <div className="flex gap-2 border-t border-gray-700 pt-3">
                          <button
                            onClick={() => handleOpenTierModal(tier)}
                            className="flex-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-colors"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDeleteTier(tier.id)}
                            className="flex-1 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-medium transition-colors"
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.2} direction="up" className="mining-card mb-6">
            <div className="binance-card-header">
              <div>
                <h2 className="text-lg sm:text-xl font-bold">⏳ Pending Invoices</h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">
                  Awaiting payment confirmation: <span className="text-yellow-500 font-bold">{pendingInvoices.length}</span>
                </p>
              </div>
            </div>
            <div className="p-4 sm:p-6">
              {pendingInvoices.length === 0 ? (
                <div className="text-center py-8 sm:py-12">
                  <span className="text-4xl sm:text-5xl mb-4 block">💳</span>
                  <p className="text-gray-400 text-sm">No pending invoices</p>
                </div>
              ) : (
                <div className="mobile-scroll">
                  <table className="mining-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Tier</th>
                        <th>Amount</th>
                        <th>Currency</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingInvoices.map((invoice: any) => (
                        <tr key={invoice.id}>
                          <td>
                            <span className="font-semibold text-yellow-500">{invoice.username}</span>
                          </td>
                          <td>
                            <span className="px-2 py-1 bg-yellow-500 bg-opacity-20 text-yellow-500 rounded text-xs">
                              {invoice.tier_name}
                            </span>
                          </td>
                          <td className="font-bold">${invoice.amount_usd}</td>
                          <td className="uppercase text-xs">{invoice.currency}</td>
                          <td>
                            <span className={`px-2 py-1 rounded text-xs ${
                              invoice.payment_status === 'waiting' || invoice.payment_status === 'pending' 
                                ? 'bg-yellow-500 bg-opacity-20 text-yellow-500'
                                : invoice.payment_status === 'confirmed' || invoice.payment_status === 'finished'
                                ? 'bg-green-500 bg-opacity-20 text-green-500'
                                : invoice.payment_status === 'failed' || invoice.payment_status === 'expired'
                                ? 'bg-red-500 bg-opacity-20 text-red-500'
                                : 'bg-gray-500 bg-opacity-20 text-gray-400'
                            }`}>
                              {invoice.payment_status || 'unknown'}
                            </span>
                          </td>
                          <td className="text-xs sm:text-sm text-gray-400">
                            {new Date(invoice.created_at).toLocaleDateString()}
                          </td>
                          <td>
                            <div className="flex gap-2 flex-wrap">
                              {!invoice.nowpayments_invoice_url && (
                                <button
                                  onClick={() => handleGeneratePaymentLink(invoice.id)}
                                  disabled={generatingLink === invoice.id}
                                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
                                >
                                  {generatingLink === invoice.id ? '⏳' : '🔗 Generate Link'}
                                </button>
                              )}
                              {invoice.nowpayments_invoice_id && (
                                <button
                                  onClick={() => handleVerifyPayment(invoice.id)}
                                  disabled={verifyingPayment === invoice.id}
                                  className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
                                >
                                  {verifyingPayment === invoice.id ? '⏳' : '🔍 Verify'}
                                </button>
                              )}
                              <button
                                onClick={() => handleMarkPaid(invoice.id)}
                                disabled={processingInvoice === invoice.id}
                                className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
                              >
                                {processingInvoice === invoice.id ? '⏳' : '⚡ Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </AnimatedCard>

          {finishedInvoices.length > 0 && (
            <AnimatedCard delay={0.25} direction="up" className="mining-card mb-6">
              <div className="binance-card-header">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold">💰 Finished Payments - Needs Activation</h2>
                  <p className="text-xs sm:text-sm text-gray-400 mt-1">
                    Paid invoices awaiting manual activation: <span className="text-orange-500 font-bold">{finishedInvoices.length}</span>
                  </p>
                </div>
              </div>
              <div className="p-4 sm:p-6">
                <div className="bg-orange-500 bg-opacity-10 border border-orange-500 rounded-lg p-4 mb-4">
                  <p className="text-orange-500 text-sm font-semibold mb-2">⚠️ Action Required</p>
                  <p className="text-gray-300 text-sm">
                    These invoices have confirmed payments but subscriptions haven't been activated yet. 
                    Click "⚡ Activate" to manually activate the subscription for each user.
                  </p>
                </div>
                <div className="mobile-scroll">
                  <table className="mining-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Tier</th>
                        <th>Amount</th>
                        <th>Payment Status</th>
                        <th>Created</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {finishedInvoices.map((invoice: any) => (
                        <tr key={invoice.id} className="bg-orange-500 bg-opacity-5">
                          <td>
                            <span className="font-semibold text-yellow-500">{invoice.username}</span>
                          </td>
                          <td>
                            <span className="px-2 py-1 bg-yellow-500 bg-opacity-20 text-yellow-500 rounded text-xs">
                              {invoice.tier_name}
                            </span>
                          </td>
                          <td className="font-bold">${invoice.amount_usd}</td>
                          <td>
                            <span className="px-2 py-1 bg-green-500 bg-opacity-20 text-green-500 rounded text-xs">
                              ✓ {invoice.payment_status}
                            </span>
                          </td>
                          <td className="text-xs sm:text-sm text-gray-400">
                            {new Date(invoice.created_at).toLocaleDateString()}
                          </td>
                          <td>
                            <button
                              onClick={() => handleMarkPaid(invoice.id)}
                              disabled={processingInvoice === invoice.id}
                              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded text-sm font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                            >
                              {processingInvoice === invoice.id ? '⏳ Activating...' : '⚡ Activate Now'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </AnimatedCard>
          )}

          <AnimatedCard delay={0.3} direction="up" className="mining-card">
            <div className="binance-card-header">
              <div>
                <h2 className="text-lg sm:text-xl font-bold">✅ Paid Invoices</h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">
                  Completed payments: <span className="text-green-500 font-bold">{paidInvoices.length}</span>
                </p>
              </div>
            </div>
            <div className="p-4 sm:p-6">
              {paidInvoices.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-400 text-sm">No paid invoices yet</p>
                </div>
              ) : (
                <div className="mobile-scroll">
                  <table className="mining-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Tier</th>
                        <th>Amount</th>
                        <th>Paid At</th>
                        <th>Invoice</th>
                        <th>Subscription</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paidInvoices.slice(0, 20).map((invoice: any) => {
                        const userSub = subscriptions[invoice.username];
                        const isSubActive = userSub && userSub.is_active;
                        const subExpired = userSub && !userSub.is_active;
                        
                        return (
                          <tr key={invoice.id}>
                            <td>
                              <span className="font-semibold text-yellow-500">{invoice.username}</span>
                            </td>
                            <td>
                              <span className="px-2 py-1 bg-yellow-500 bg-opacity-20 text-yellow-500 rounded text-xs">
                                {invoice.tier_name}
                              </span>
                            </td>
                            <td className="font-bold">${invoice.amount_usd}</td>
                            <td className="text-xs sm:text-sm text-gray-400">
                              {invoice.paid_at ? new Date(invoice.paid_at).toLocaleDateString() : '-'}
                            </td>
                            <td>
                              <span className="px-2 py-1 bg-green-500 bg-opacity-20 text-green-500 rounded text-xs">
                                ✓ Paid
                              </span>
                            </td>
                            <td>
                              {isSubActive ? (
                                <div className="flex flex-col gap-1">
                                  <span className="px-2 py-1 bg-green-500 bg-opacity-20 text-green-500 rounded text-xs whitespace-nowrap">
                                    ✓ Active
                                  </span>
                                  <span className="text-xs text-gray-400">
                                    Exp: {new Date(userSub.end_date).toLocaleDateString()}
                                  </span>
                                </div>
                              ) : subExpired ? (
                                <span className="px-2 py-1 bg-gray-500 bg-opacity-20 text-gray-400 rounded text-xs whitespace-nowrap">
                                  ⏱ Expired
                                </span>
                              ) : (
                                <span className="px-2 py-1 bg-red-500 bg-opacity-20 text-red-500 rounded text-xs whitespace-nowrap">
                                  ✗ Not Active
                                </span>
                              )}
                            </td>
                            <td>
                              <div className="flex gap-2 flex-wrap">
                                {!isSubActive && (
                                  <button
                                    onClick={() => handleMarkPaid(invoice.id)}
                                    disabled={processingInvoice === invoice.id}
                                    className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded text-xs font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                                  >
                                    {processingInvoice === invoice.id ? '⏳' : '⚡ Activate'}
                                  </button>
                                )}
                                {isSubActive && (
                                  <button
                                    onClick={() => handleSendWelcomeEmail(invoice.username)}
                                    disabled={sendingEmail === invoice.username}
                                    className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
                                  >
                                    {sendingEmail === invoice.username ? '⏳' : '📧 Send Email'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </AnimatedCard>
        </main>

        <Footer />
      </div>

      {showTierModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4" style={{ zIndex: 9999 }} onClick={() => setShowTierModal(false)}>
          <div className="mining-card max-w-lg w-full relative" style={{ zIndex: 10000 }} onClick={(e) => e.stopPropagation()}>
            <div className="binance-card-header">
              <h2 className="text-xl font-bold">{editingTier ? '✏️ Edit Tier' : '+ Create Subscription Tier'}</h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Tier Name *</label>
                  <input
                    type="text"
                    value={tierForm.name}
                    onChange={(e) => setTierForm({...tierForm, name: e.target.value})}
                    placeholder="e.g., Premium 30-Day"
                    className="w-full px-4 py-2 bg-white border border-gray-700 rounded placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                    style={{ color: '#000' }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Duration (days) *</label>
                    <input
                      type="number"
                      value={tierForm.duration_days === 0 ? '' : tierForm.duration_days}
                      onChange={(e) => setTierForm({...tierForm, duration_days: e.target.value === '' ? 0 : parseInt(e.target.value)})}
                      placeholder="30"
                      className="w-full px-4 py-2 bg-white border border-gray-700 rounded placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                      style={{ color: '#000' }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Price (USD) *</label>
                    <input
                      type="number"
                      value={tierForm.price_usd === 0 ? '' : tierForm.price_usd}
                      onChange={(e) => setTierForm({...tierForm, price_usd: e.target.value === '' ? 0 : parseFloat(e.target.value)})}
                      step="0.01"
                      placeholder="50"
                      className="w-full px-4 py-2 bg-white border border-gray-700 rounded placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                      style={{ color: '#000' }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">IGP Boost (%)</label>
                    <input
                      type="number"
                      value={tierForm.points_boost_percentage === 0 ? '' : tierForm.points_boost_percentage}
                      onChange={(e) => setTierForm({...tierForm, points_boost_percentage: e.target.value === '' ? 0 : parseFloat(e.target.value)})}
                      step="0.1"
                      placeholder="5"
                      className="w-full px-4 py-2 bg-white border border-gray-700 rounded placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                      style={{ color: '#000' }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Daily Airdrop (ITC coins)</label>
                    <input
                      type="number"
                      value={tierForm.daily_airdrop_amount === 0 ? '' : tierForm.daily_airdrop_amount}
                      onChange={(e) => setTierForm({...tierForm, daily_airdrop_amount: e.target.value === '' ? 0 : parseFloat(e.target.value)})}
                      step="0.01"
                      placeholder="100"
                      className="w-full px-4 py-2 bg-white border border-gray-700 rounded placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                      style={{ color: '#000' }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Max Nodes Allowed *</label>
                    <input
                      type="number"
                      value={tierForm.max_nodes === 0 ? '' : tierForm.max_nodes}
                      onChange={(e) => setTierForm({...tierForm, max_nodes: e.target.value === '' ? 0 : parseInt(e.target.value)})}
                      placeholder="5"
                      max="100"
                      className="w-full px-4 py-2 bg-white border border-gray-700 rounded placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                      style={{ color: '#000' }}
                    />
                    <p className="text-xs text-gray-400 mt-1">Free users can only register 1 node. Premium users with this tier can register up to {tierForm.max_nodes || 0} nodes.</p>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Managed Nodes Limit</label>
                    <input
                      type="number"
                      value={tierForm.managed_nodes_limit === 0 ? '' : tierForm.managed_nodes_limit}
                      onChange={(e) => setTierForm({...tierForm, managed_nodes_limit: e.target.value === '' ? 0 : parseInt(e.target.value)})}
                      placeholder="0"
                      max="10"
                      className="w-full px-4 py-2 bg-white border border-gray-700 rounded placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                      style={{ color: '#000' }}
                    />
                    <p className="text-xs text-gray-400 mt-1">Maximum managed VPS nodes (0 = disabled, BASIC: 1, PREMIUM: 2, ELITE: 3)</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Custom Benefits (Marketing Copy)</label>
                  <textarea
                    value={tierForm.benefits}
                    onChange={(e) => setTierForm({...tierForm, benefits: e.target.value})}
                    placeholder="Enter additional benefits or marketing text for this tier (e.g., Priority support, Exclusive features, etc.)"
                    rows={4}
                    className="w-full px-4 py-2 bg-white border border-gray-700 rounded placeholder-gray-400 focus:border-yellow-500 focus:outline-none resize-none"
                    style={{ color: '#000' }}
                  />
                  <p className="text-xs text-gray-400 mt-1">💡 This text will be displayed on the landing page and subscription selection page. Use line breaks for bullet points.</p>
                </div>

                <div className="bg-blue-500 bg-opacity-10 border border-blue-500 rounded p-3">
                  <p className="text-xs text-blue-400">
                    💡 This tier will be available for users to purchase via NowPayments (BTC, ETH, USDT, LTC).
                  </p>
                </div>

                <div className="flex gap-3 pt-4 border-t border-gray-700">
                  <button
                    onClick={() => setShowTierModal(false)}
                    className="flex-1 mining-btn-secondary px-4 py-2"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveTier}
                    className="flex-1 mining-btn px-4 py-2"
                  >
                    {editingTier ? 'Update Tier' : 'Create Tier'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
