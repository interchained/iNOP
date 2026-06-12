'use client';

import { apiUrl } from '../../../lib/api';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import AnimatedCard from '../../components/AnimatedCard';
import AnimatedBackground from '../../components/AnimatedBackground';
import LoadingScreen from '../../components/LoadingScreen';
import Footer from '../../components/Footer';
import UltimateEliteBadge from '../../components/UltimateEliteBadge';
import WalletAddressModal from '../../components/WalletAddressModal';

export default function SubscriptionPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tiers, setTiers] = useState<any[]>([]);
  const [subscription, setSubscription] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [creatingInvoice, setCreatingInvoice] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState('usdtbsc'); // USDT BSC default (lowest minimum + low fees)
  const [nodeCount, setNodeCount] = useState(0);
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState('');
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState('');
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [selectedTier, setSelectedTier] = useState<any>(null);
  const [isUpgradeMode, setIsUpgradeMode] = useState(false);
  const [managedNodes, setManagedNodes] = useState<any[]>([]);
  const router = useRouter();

  const paymentOptions = [
    { value: 'usdtbsc', label: 'USDT', network: 'BSC (BEP20)', icon: '₮', recommended: true },
    // V2: Uncomment to enable additional payment currencies
    // { value: 'usdttrc20', label: 'USDT', network: 'Tron (TRC20)', icon: '₮' },
    // { value: 'usdterc20', label: 'USDT', network: 'Ethereum (ERC20)', icon: '₮' },
    // { value: 'usdcerc20', label: 'USDC', network: 'Ethereum (ERC20)', icon: '💵' },
    // { value: 'btc', label: 'Bitcoin', network: 'BTC Network', icon: '₿' },
    // { value: 'eth', label: 'Ethereum', network: 'ETH Network', icon: 'Ξ' },
  ];

  

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token) {
      router.push('/auth/login');
      return;
    }

    if (userData) {
      setUser(JSON.parse(userData));
      loadData(token);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = async (token: string) => {
    try {
      const [tiersRes, subRes, invoicesRes, dashRes, managedNodesRes] = await Promise.all([
        axios.get(apiUrl('/api/subscriptions/tiers')),
        axios.get(apiUrl('/api/subscriptions/my-subscription'), {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(apiUrl('/api/subscriptions/my-invoices'), {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(apiUrl('/api/monitoring/dashboard'), {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(apiUrl('/api/managed-nodes'), {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: [] }))
      ]);

      setTiers(tiersRes.data.tiers || []);
      setSubscription(subRes.data.subscription);
      setInvoices(invoicesRes.data.invoices || []);
      setNodeCount(dashRes.data.nodes?.length || 0);
      setManagedNodes(managedNodesRes.data || []);
    } catch (err) {
      console.error('Failed to load subscription data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (tierId: string, isUpgrade: boolean = false) => {
    // Find the tier
    const tier = tiers.find((t: any) => t.id === tierId);
    if (!tier) return;

    // Show wallet address modal
    setSelectedTier(tier);
    setIsUpgradeMode(isUpgrade);
    setShowWalletModal(true);
  };

  const handleWalletConfirm = async (walletAddress: string) => {
    const token = localStorage.getItem('token');
    if (!token || !selectedTier) return;

    setCreatingInvoice(true);
    try {
      const response = await axios.post(
        apiUrl('/api/subscriptions/create-invoice'),
        { 
          tier_id: selectedTier.id, 
          currency: selectedCurrency,
          wallet_address: walletAddress || undefined
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setShowWalletModal(false);
      if (isUpgradeMode) {
        alert('Upgrade invoice created! Your subscription will be extended by +30 days. Check your invoices below for payment details.');
      } else {
        alert('Invoice created! Check your invoices below for payment details.');
      }
      loadData(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create invoice');
    } finally {
      setCreatingInvoice(false);
    }
  };

  const handleRecovery = async () => {
    if (!recoveryToken.trim()) {
      setRecoveryError('Please enter your Payment ID');
      return;
    }

    setRecoveryLoading(true);
    setRecoveryError('');
    setRecoverySuccess('');

    try {
      const response = await axios.post(apiUrl('/api/subscriptions/public/verify-payment'), null, {
        params: { payment_id: recoveryToken.trim() }
      });

      setRecoverySuccess(response.data.message || 'Payment verified successfully! Your subscription has been activated.');
      setRecoveryToken('');
      
      // Reload subscription data
      const token = localStorage.getItem('token');
      if (token) {
        loadData(token);
      }
      
      // Auto-hide after 5 seconds
      setTimeout(() => {
        setRecoverySuccess('');
        setShowRecovery(false);
      }, 5000);
    } catch (err: any) {
      setRecoveryError(err.response?.data?.detail || 'Failed to verify payment. Please check your Payment ID and try again.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  // Helper function to filter tiers for upgrades
  const getAvailableTiers = () => {
    if (!subscription || !subscription.is_active) {
      // Not subscribed, show all tiers
      return tiers;
    }

    // Find current tier's price
    const currentTier = tiers.find((t: any) => t.id === subscription.tier_id);
    if (!currentTier) {
      return tiers;
    }

    // Show only tiers with higher price (upgrades only)
    return tiers.filter((t: any) => t.price_usd > currentTier.price_usd);
  };

  // Helper function to check if a tier is an upgrade
  const isUpgrade = (tier: any) => {
    if (!subscription || !subscription.is_active) {
      return false;
    }
    const currentTier = tiers.find((t: any) => t.id === subscription.tier_id);
    return currentTier && tier.price_usd > currentTier.price_usd;
  };

  if (loading) {
    return <LoadingScreen onDismiss={() => setLoading(false)} />;
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      <AnimatedBackground />
      
      <div className="relative z-10 min-h-screen flex flex-col">
        <header className="binance-header">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/dashboard')}
                className="mining-btn px-4 py-2"
              >
                ← Dashboard
              </button>
              <h1 className="text-xl md:text-2xl font-bold">Premium Membership</h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-yellow-500 font-bold">{user?.username}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
          {subscription && subscription.is_active && (() => {
            const currentTier = tiers.find((t: any) => t.id === subscription.tier_id);
            return (
              <AnimatedCard delay={0.1} className="mb-8">
                <UltimateEliteBadge 
                  tierName={subscription.tier_name} 
                  expiresAt={subscription.end_date}
                  subscriptionId={subscription.id}
                  currentNodes={nodeCount}
                  maxNodes={subscription.max_nodes || 5}
                  dailyAirdrop={currentTier?.daily_airdrop}
                  pointsBoost={currentTier?.points_boost}
                />
              </AnimatedCard>
            );
          })()}

          <div className="mb-8">
            {subscription && subscription.is_active ? (
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold mb-2">⬆️ Upgrade Your Membership</h2>
                <p className="text-gray-400">Extend your subscription by +30 days and unlock more benefits</p>
              </div>
            ) : (
              <h2 className="text-2xl font-bold mb-6 text-center">Choose Your Plan</h2>
            )}
            
            {getAvailableTiers().length === 0 ? (
              subscription && subscription.is_active ? (
                <div className="text-center py-12">
                  <span className="text-6xl mb-4 block">🏆</span>
                  <p className="text-xl font-bold text-gray-300 mb-2">You're on the Highest Tier!</p>
                  <p className="text-gray-400">
                    No upgrades available. You're already enjoying maximum benefits!
                  </p>
                </div>
              ) : (
                <div className="text-center py-12">
                  <span className="text-6xl mb-4 block">💎</span>
                  <p className="text-xl font-bold text-gray-300 mb-2">No Subscription Plans Available Yet</p>
                  <p className="text-gray-400">
                    Subscription tiers are being configured. Check back soon!
                  </p>
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                {getAvailableTiers().sort((a: any, b: any) => a.price_usd - b.price_usd).map((tier: any, index: number) => {
                  const tierIsUpgrade = isUpgrade(tier);
                  const isPremium = tier.name.toLowerCase().includes('premium');
                  const isVIP = tier.name.toLowerCase().includes('vip');
                  
                  return (
                    <AnimatedCard key={tier.id} delay={0.2 + index * 0.1} direction="up">
                      <div className={`relative h-full flex flex-col rounded-2xl overflow-hidden border-2 transition-all duration-300 hover:scale-105 hover:shadow-2xl ${
                        isVIP 
                          ? 'bg-gradient-to-br from-purple-900/40 via-pink-900/30 to-yellow-900/40 border-yellow-500 shadow-lg shadow-yellow-500/30'
                          : isPremium
                          ? 'bg-gradient-to-br from-blue-900/40 via-cyan-900/30 to-teal-900/40 border-yellow-500 shadow-lg shadow-yellow-500/30'
                          : 'bg-gradient-to-br from-gray-900/60 via-gray-800/40 to-gray-900/60 border-yellow-500 shadow-lg shadow-yellow-500/30'
                      }`}>
                        {/* Premium Badge */}
                        {tierIsUpgrade && (
                          <div className="absolute -top-2 -right-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-xs px-3 py-1.5 rounded-full font-bold shadow-lg z-10 animate-pulse">
                            +{tier.duration_days} Days
                          </div>
                        )}

                        {/* Card Header */}
                        <div className={`text-center pt-8 pb-6 px-6 relative ${
                          isVIP
                            ? 'bg-gradient-to-b from-yellow-500/10 to-transparent'
                            : isPremium
                            ? 'bg-gradient-to-b from-cyan-500/10 to-transparent'
                            : 'bg-gradient-to-b from-gray-500/10 to-transparent'
                        }`}>
                          <h3 className={`text-2xl font-black mb-3 ${
                            isVIP 
                              ? 'bg-gradient-to-r from-yellow-400 via-pink-400 to-purple-400 bg-clip-text text-transparent'
                              : isPremium
                              ? 'bg-gradient-to-r from-cyan-400 via-blue-400 to-teal-400 bg-clip-text text-transparent'
                              : 'text-gray-300'
                          }`}>
                            {tier.name}
                          </h3>
                          <div className={`text-5xl font-black mb-2 ${
                            isVIP ? 'text-yellow-400' : isPremium ? 'text-cyan-400' : 'text-gray-300'
                          }`}>
                            ${tier.price_usd}
                          </div>
                          <p className="text-sm text-gray-400 font-medium">{tier.duration_days} days access</p>
                        </div>
                        
                        {/* Features */}
                        <div className="flex-1 px-6 py-4 space-y-3 text-center">
                          <div className="flex items-center justify-center gap-3">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                              isVIP ? 'bg-yellow-500/20' : isPremium ? 'bg-cyan-500/20' : 'bg-green-500/20'
                            }`}>
                              <span className={isVIP ? 'text-yellow-400' : isPremium ? 'text-cyan-400' : 'text-green-500'}>✓</span>
                            </div>
                            <span className="text-sm font-semibold text-gray-200">
                              <span className={isVIP ? 'text-yellow-400' : isPremium ? 'text-cyan-400' : 'text-green-400'}>
                                +{tier.points_boost_percentage}%
                              </span> IGP Boost
                            </span>
                          </div>
                          <div className="flex items-center justify-center gap-3">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                              isVIP ? 'bg-yellow-500/20' : isPremium ? 'bg-cyan-500/20' : 'bg-green-500/20'
                            }`}>
                              <span className={isVIP ? 'text-yellow-400' : isPremium ? 'text-cyan-400' : 'text-green-500'}>✓</span>
                            </div>
                            <span className="text-sm font-semibold text-gray-200">
                              <span className={isVIP ? 'text-yellow-400' : isPremium ? 'text-cyan-400' : 'text-green-400'}>
                                {tier.daily_airdrop_amount} ITC
                              </span> Daily Airdrop
                            </span>
                          </div>
                          <div className="flex items-center justify-center gap-3">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                              isVIP ? 'bg-yellow-500/20' : isPremium ? 'bg-cyan-500/20' : 'bg-green-500/20'
                            }`}>
                              <span className={isVIP ? 'text-yellow-400' : isPremium ? 'text-cyan-400' : 'text-green-500'}>✓</span>
                            </div>
                            <span className="text-sm font-bold text-gray-200">
                              Up to <span className={isVIP ? 'text-yellow-400' : isPremium ? 'text-cyan-400' : 'text-green-400'}>
                                {tier.max_nodes || 5} Nodes
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center justify-center gap-3">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                              isVIP ? 'bg-yellow-500/20' : isPremium ? 'bg-cyan-500/20' : 'bg-green-500/20'
                            }`}>
                              <span className={isVIP ? 'text-yellow-400' : isPremium ? 'text-cyan-400' : 'text-green-500'}>✓</span>
                            </div>
                            <span className="text-sm font-semibold text-gray-200">Priority Support</span>
                          </div>
                          {tier.benefits && tier.benefits.split('\n').map((benefit: string, i: number) => (
                            benefit.trim() && (
                              <div key={i} className="flex items-center justify-center gap-3">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                                  isVIP ? 'bg-purple-500/20' : isPremium ? 'bg-purple-500/20' : 'bg-purple-500/20'
                                }`}>
                                  <span className="text-purple-400">✓</span>
                                </div>
                                <span className="text-sm font-semibold text-gray-200">{benefit.trim()}</span>
                              </div>
                            )
                          ))}
                        </div>

                        {/* CTA Button */}
                        <div className="px-6 pb-6">
                          <button
                            onClick={() => handleSubscribe(tier.id, tierIsUpgrade)}
                            disabled={creatingInvoice}
                            className="mining-btn w-full py-4 text-base disabled:opacity-50"
                          >
                            {tierIsUpgrade ? `Upgrade to ${tier.name}` : `Get ${tier.name}`}
                          </button>
                        </div>
                      </div>
                    </AnimatedCard>
                  );
                })}
              </div>
            )}

            {getAvailableTiers().length > 0 && (
              <div className="mb-8">
                <h3 className="text-center text-lg font-bold mb-4">Choose Payment Method</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 max-w-4xl mx-auto">
                  {paymentOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setSelectedCurrency(option.value)}
                      className={`p-4 rounded-lg border-2 transition-all relative ${
                        selectedCurrency === option.value
                          ? 'border-yellow-500 bg-yellow-500 bg-opacity-20 shadow-lg'
                          : 'border-gray-700 bg-gray-800 bg-opacity-30 hover:border-yellow-500'
                      }`}
                    >
                      {option.recommended && (
                        <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
                          Best Choice
                        </div>
                      )}
                      <div className="text-3xl mb-2">{option.icon}</div>
                      <div className="font-bold text-gray-200">{option.label}</div>
                      <div className="text-xs text-gray-400 mt-1">{option.network}</div>
                    </button>
                  ))}
                </div>
                <p className="text-center text-xs text-gray-500 mt-3">
                  ✓ Auto-fallback enabled: If unavailable, system will try alternative currencies
                </p>
              </div>
            )}
          </div>

          {/* Payment Recovery/Verification Panel */}
          <AnimatedCard delay={0.3} className="mb-8">
            <div className="bg-gradient-to-br from-blue-900/20 to-blue-950/20 border border-blue-500/30 rounded-xl p-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-blue-400 flex items-center gap-2">
                    🔍 Payment Verification
                  </h2>
                  <p className="text-gray-400 text-sm">Verify your subscription payment manually</p>
                </div>
                <button
                  onClick={() => setShowRecovery(!showRecovery)}
                  className="mining-btn px-4 py-2 text-sm whitespace-nowrap"
                  style={{
                    WebkitTapHighlightColor: 'transparent',
                    touchAction: 'manipulation',
                  }}
                >
                  {showRecovery ? 'Hide Panel' : 'Show Panel'}
                </button>
              </div>

              {showRecovery && (
                <div className="space-y-4 border-t border-blue-500/20 pt-4">
                  <div className="bg-blue-950/30 border border-blue-500/20 rounded-lg p-4">
                    <p className="text-gray-300 text-sm leading-relaxed">
                      <strong className="text-blue-400">💡 When to use this:</strong><br/>
                      If you paid for a subscription but it hasn't activated automatically, enter your <strong>Payment ID</strong> from the NowPayments confirmation email to verify the payment manually.
                      <br/><br/>
                      <strong className="text-blue-400">📧 Where to find it:</strong><br/>
                      Look for the transaction number in the email from NOWPayments (e.g., "Your transaction 4936225831 has been successfully processed!")
                    </p>
                  </div>

                  {recoverySuccess && (
                    <div className="p-4 bg-green-500/10 border border-green-500/50 rounded-lg animate-pulse">
                      <p className="text-green-400 font-medium">{recoverySuccess}</p>
                    </div>
                  )}

                  {recoveryError && (
                    <div className="p-4 bg-red-500/10 border border-red-500/50 rounded-lg">
                      <p className="text-red-400">{recoveryError}</p>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      Payment ID (Transaction Number)
                    </label>
                    <input
                      type="text"
                      value={recoveryToken}
                      onChange={(e) => setRecoveryToken(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white font-mono focus:border-blue-500 focus:outline-none transition-colors"
                      placeholder="e.g., 4936225831"
                      disabled={recoveryLoading}
                      style={{
                        WebkitTapHighlightColor: 'transparent',
                        touchAction: 'manipulation',
                      }}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Enter the transaction number from your NowPayments email
                    </p>
                  </div>

                  <button
                    onClick={handleRecovery}
                    disabled={recoveryLoading || !recoveryToken.trim()}
                    className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:from-gray-700 disabled:to-gray-800 disabled:cursor-not-allowed rounded-lg font-bold transition-all transform hover:scale-105 shadow-lg"
                    style={{
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                      userSelect: 'none',
                    }}
                  >
                    {recoveryLoading ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                        Verifying Payment...
                      </span>
                    ) : (
                      '🔍 Verify My Payment'
                    )}
                  </button>

                  <p className="text-xs text-gray-500 text-center">
                    Can't find your Payment ID? Check the email from NOWPayments (transaction number) after completing your purchase.
                  </p>
                </div>
              )}
            </div>
          </AnimatedCard>

          {/* My Managed Nodes Section */}
          {managedNodes.length > 0 && (
            <div className="mining-card">
              <div className="binance-card-header">
                <h2 className="text-xl font-bold">🖥️ My Managed VPS Nodes</h2>
              </div>
              <div className="p-6">
                <div className="mobile-scroll">
                  <table className="mining-table">
                    <thead>
                      <tr>
                        <th>IP Address</th>
                        <th>Status</th>
                        <th>Tier</th>
                        <th>P2P Endpoint</th>
                        <th>Expires</th>
                      </tr>
                    </thead>
                    <tbody>
                      {managedNodes.map((node: any) => (
                        <tr key={node.id}>
                          <td className="font-mono text-sm">
                            {node.ip_address || <span className="text-gray-500 italic">Provisioning...</span>}
                          </td>
                          <td>
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                              node.status === 'online' ? 'bg-green-500/20 text-green-400' :
                              node.status === 'provisioning' ? 'bg-blue-500/20 text-blue-400' :
                              node.status === 'syncing' ? 'bg-yellow-500/20 text-yellow-400' :
                              node.status === 'installing' ? 'bg-purple-500/20 text-purple-400' :
                              node.status === 'error' ? 'bg-red-500/20 text-red-400' :
                              'bg-gray-500/20 text-gray-400'
                            }`}>
                              {node.status.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <span className={`text-sm font-bold ${
                              node.tier === 'ELITE' ? 'text-purple-400' :
                              node.tier === 'PREMIUM' ? 'text-blue-400' :
                              'text-green-400'
                            }`}>
                              {node.tier}
                            </span>
                          </td>
                          <td className="font-mono text-xs text-gray-400">
                            {node.p2p_endpoint || 'Setting up...'}
                          </td>
                          <td className="text-sm text-gray-400">
                            {new Date(node.expires_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                  <p className="text-sm text-blue-300">
                    <strong>ℹ️ Note:</strong> Your VPS will automatically provision and sync with the Interchained network. Once online, it will automatically register as a P2P node and start earning points!
                  </p>
                </div>
              </div>
            </div>
          )}

          {invoices.length > 0 && (
            <div className="mining-card">
              <div className="binance-card-header">
                <h2 className="text-xl font-bold">📄 My Invoices</h2>
              </div>
              <div className="p-6">
                <div className="mobile-scroll">
                  <table className="mining-table">
                    <thead>
                      <tr>
                        <th>Plan</th>
                        <th>Amount</th>
                        <th>Currency</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((invoice: any) => (
                        <tr key={invoice.id}>
                          <td>{invoice.tier_name}</td>
                          <td className="text-yellow-500">${invoice.amount_usd}</td>
                          <td className="uppercase">{invoice.currency}</td>
                          <td>
                            <span className={`px-2 py-1 rounded text-xs font-semibold uppercase ${
                              ['paid', 'finished', 'confirmed', 'sending', 'sent'].includes(invoice.payment_status)
                                ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 text-green-400 border border-green-500/30'
                                : invoice.payment_status === 'pending'
                                ? 'bg-yellow-500 bg-opacity-20 text-yellow-400'
                                : 'bg-red-500 bg-opacity-20 text-red-400'
                            }`}>
                              {['paid', 'finished', 'confirmed', 'sending', 'sent'].includes(invoice.payment_status) ? 'ACTIVE ⭐' : invoice.payment_status}
                            </span>
                          </td>
                          <td className="text-sm text-gray-400">
                            {new Date(invoice.created_at).toLocaleDateString()}
                          </td>
                          <td>
                            {invoice.payment_status === 'pending' && invoice.nowpayments_invoice_url && (
                              <a
                                href={invoice.nowpayments_invoice_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-yellow-500 hover:text-yellow-400 underline text-sm"
                              >
                                💳 Pay Now
                              </a>
                            )}
                            {invoice.payment_status === 'pending' && !invoice.nowpayments_invoice_url && (
                              <span className="text-gray-400 text-xs">
                                Contact admin to complete payment
                              </span>
                            )}
                            {['paid', 'finished', 'confirmed', 'sending', 'sent'].includes(invoice.payment_status) && (
                              <span className="text-green-500 text-sm font-bold">✓ Active</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>

        <Footer />
      </div>

      {/* Wallet Address Modal */}
      <WalletAddressModal
        isOpen={showWalletModal}
        tierName={selectedTier?.name || ''}
        price={selectedTier?.price_usd || 0}
        isUpgrade={isUpgradeMode}
        onConfirm={handleWalletConfirm}
        onCancel={() => setShowWalletModal(false)}
        loading={creatingInvoice}
      />
    </div>
  );
}
