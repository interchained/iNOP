'use client';

import { apiUrl } from '../../../../lib/api';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import AnimatedCard from '../../../components/AnimatedCard';
import AnimatedBackground from '../../../components/AnimatedBackground';
import LoadingScreen from '../../../components/LoadingScreen';
import Footer from '../../../components/Footer';
import PayoutPSBTModal from '../../../components/PayoutPSBTModal';
import Airdrop2FAModal from '../../dashboard/components/Airdrop2FAModal';

export default function AdminAirdropsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [airdrops, setAirdrops] = useState<any[]>([]);
  const [exporting, setExporting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [showPSBTModal, setShowPSBTModal] = useState(false);
  const [psbtData, setPsbtData] = useState<any>(null);
  const [generatingPSBT, setGeneratingPSBT] = useState(false);
  const [broadcastingTx, setBroadcastingTx] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [generatingAirdrop, setGeneratingAirdrop] = useState(false);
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

      // Check if user is super admin
      if (response.data.role !== 'super_admin') {
        alert('Access denied. Super admin only.');
        router.push('/dashboard');
        return;
      }

      setUser(response.data);
      loadAirdrops(token);

      // Auto-refresh every 10 seconds
      const interval = setInterval(() => {
        loadAirdrops(token);
      }, 10000);

      return () => clearInterval(interval);
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/auth/login');
    }
  };

  const loadAirdrops = async (token: string) => {
    try {
      const response = await axios.get(apiUrl('/api/subscriptions/admin/airdrops'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAirdrops(response.data.airdrops || []);
    } catch (err) {
      console.error('Failed to load airdrops', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    const token = localStorage.getItem('token');
    setExporting(true);
    try {
      const response = await axios.get(apiUrl('/api/subscriptions/admin/airdrops/export'), {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `airdrops_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  const handleMarkAsPaid = async () => {
    const token = localStorage.getItem('token');
    if (!confirm(`Are you sure you want to mark all ${airdrops.length} airdrop claims as paid? This will clear the list permanently.`)) {
      return;
    }

    setClearing(true);
    try {
      const response = await axios.post(
        apiUrl('/api/subscriptions/admin/airdrops/clear'),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`✅ ${response.data.cleared_count} airdrop claims marked as paid and cleared!`);
      loadAirdrops(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to clear airdrops');
    } finally {
      setClearing(false);
    }
  };

  const handleGeneratePSBT = async () => {
    if (airdrops.length === 0) {
      alert('No pending airdrops to process');
      return;
    }

    const token = localStorage.getItem('token');
    
    // Check if user has 2FA enabled
    try {
      const statusResponse = await axios.get(apiUrl('/api/auth/2fa/status'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!statusResponse.data.enabled) {
        alert('⚠️ 2FA Required\n\nYou must enable 2FA to generate airdrop transactions.\n\nPlease go to Settings to set up 2FA first.');
        router.push('/settings');
        return;
      }
      
      // Show 2FA modal
      setShow2FAModal(true);
    } catch (err) {
      alert('Failed to check 2FA status');
    }
  };

  const handleVerified2FA = async (code: string) => {
    setGeneratingAirdrop(true);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(apiUrl('/api/subscriptions/admin/airdrops/generate-psbt'),
        { totp_code: code },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setShow2FAModal(false);
      setPsbtData(response.data);
      setShowPSBTModal(true);
    } catch (err: any) {
      console.error('Airdrop PSBT generation error:', err);
      setGeneratingAirdrop(false);
      throw new Error(err.response?.data?.detail || 'Failed to generate airdrop transaction');
    } finally {
      setGeneratingAirdrop(false);
    }
  };

  const handleBroadcastTransaction = async () => {
    if (!psbtData) return;

    setBroadcastingTx(true);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(apiUrl('/api/subscriptions/admin/airdrops/broadcast'), {
        transaction_hex: psbtData.transaction_hex
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setShowPSBTModal(false);
      setPsbtData(null);
      alert(`✅ Airdrop Transaction Broadcasted Successfully!\n\nTransaction ID: ${response.data.transaction_id}\n\n${response.data.message}`);
      
      loadAirdrops(token!);
    } catch (err: any) {
      console.error('Airdrop broadcast error:', err);
      alert(err.response?.data?.detail || 'Failed to broadcast airdrop transaction');
    } finally {
      setBroadcastingTx(false);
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
              <h1 className="text-xl md:text-2xl font-bold">Daily Airdrops Management</h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-yellow-500 font-bold">{user?.username}</span>
              <button
                onClick={handleLogout}
                className="mining-btn-secondary px-4 py-2"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
          <AnimatedCard delay={0.1} direction="up" className="mining-card mb-6">
            <div className="binance-card-header flex justify-between items-center flex-wrap gap-3 sm:gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold">🎁 Pending Airdrop Claims</h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">
                  Total claims: <span className="text-yellow-500 font-bold">{airdrops.length}</span>
                </p>
              </div>
              <div className="flex gap-2 sm:gap-3 w-full sm:w-auto flex-wrap">
                <button
                  onClick={handleGeneratePSBT}
                  disabled={generatingPSBT || airdrops.length === 0}
                  className="mining-btn px-4 sm:px-6 py-2 sm:py-3 disabled:opacity-50 text-sm sm:text-base flex-1 sm:flex-none bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                >
                  {generatingPSBT ? '⏳ Generating...' : '💸 Generate Transaction'}
                </button>
                <button
                  onClick={handleExportCSV}
                  disabled={exporting || airdrops.length === 0}
                  className="mining-btn px-4 sm:px-6 py-2 sm:py-3 disabled:opacity-50 text-sm sm:text-base flex-1 sm:flex-none"
                >
                  {exporting ? '⏳' : '📥 Export'}
                </button>
                <button
                  onClick={handleMarkAsPaid}
                  disabled={clearing || airdrops.length === 0}
                  className="mining-btn-secondary px-4 sm:px-6 py-2 sm:py-3 disabled:opacity-50 text-sm sm:text-base flex-1 sm:flex-none"
                >
                  {clearing ? '⏳' : '✅ Mark Paid'}
                </button>
              </div>
            </div>

            <div className="p-6">
              {airdrops.length === 0 ? (
                <div className="text-center py-12">
                  <span className="text-5xl mb-4 block">📦</span>
                  <p className="text-gray-400">No pending airdrop claims</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Airdrop claims will appear here when premium members claim their daily rewards
                  </p>
                </div>
              ) : (
                <div className="mobile-scroll">
                  <table className="mining-table">
                    <thead>
                      <tr>
                        <th>Username</th>
                        <th>Tier</th>
                        <th>Wallet Address</th>
                        <th>Claimed At</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {airdrops.map((airdrop: any, index: number) => (
                        <tr key={index}>
                          <td>
                            <span className="font-semibold text-yellow-500">
                              {airdrop.username}
                            </span>
                          </td>
                          <td>
                            <span className="px-2 py-1 bg-yellow-500 bg-opacity-20 text-yellow-500 rounded text-sm">
                              {airdrop.tier_name}
                            </span>
                          </td>
                          <td className="font-mono text-sm">
                            {airdrop.wallet_address.length > 20 
                              ? `${airdrop.wallet_address.slice(0, 10)}...${airdrop.wallet_address.slice(-10)}`
                              : airdrop.wallet_address
                            }
                          </td>
                          <td className="text-sm text-gray-400">
                            {new Date(airdrop.claimed_at).toLocaleString()}
                          </td>
                          <td>
                            <span className="px-2 py-1 bg-green-500 bg-opacity-20 text-green-500 rounded text-xs">
                              Pending Distribution
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.2} direction="up" className="mining-card">
            <div className="binance-card-header">
              <h3 className="text-lg font-bold">📋 Export Instructions</h3>
            </div>
            <div className="p-6 space-y-3">
              <div className="flex items-start gap-3">
                <span className="text-yellow-500 font-bold">1.</span>
                <p className="text-gray-300 text-sm">
                  Click "Export CSV" to download all pending airdrop claims
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-yellow-500 font-bold">2.</span>
                <p className="text-gray-300 text-sm">
                  Use the CSV to send <strong className="text-yellow-500">ITC coins</strong> to user wallet addresses
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-yellow-500 font-bold">3.</span>
                <p className="text-gray-300 text-sm">
                  After sending ITC coins, click "Mark Paid" to clear the list for the next cycle
                </p>
              </div>
              <div className="bg-yellow-500 bg-opacity-10 border border-yellow-500 rounded-lg p-4 mt-4">
                <p className="text-yellow-500 text-sm font-semibold mb-2">⚠️ Important Notes:</p>
                <ul className="text-gray-300 text-sm space-y-1 list-disc list-inside">
                  <li>Verify wallet addresses before sending ITC coins</li>
                  <li>Users can claim once per day per active subscription</li>
                  <li>Airdrop amounts (in ITC) vary by subscription tier</li>
                  <li>After sending coins, click "Mark Paid" to clear the list</li>
                </ul>
              </div>
            </div>
          </AnimatedCard>
        </main>

        {show2FAModal && (
          <Airdrop2FAModal
            onVerify={handleVerified2FA}
            onCancel={() => {
              setShow2FAModal(false);
              setGeneratingAirdrop(false);
            }}
          />
        )}

        {psbtData && (
          <PayoutPSBTModal
            isOpen={showPSBTModal}
            onClose={() => {
              setShowPSBTModal(false);
              setPsbtData(null);
            }}
            payouts={psbtData.payouts}
            transactionHex={psbtData.transaction_hex}
            transactionInfo={psbtData.transaction_info}
            walletBalance={psbtData.wallet_balance}
            onBroadcast={handleBroadcastTransaction}
            broadcasting={broadcastingTx}
          />
        )}

        <Footer />
      </div>
    </div>
  );
}
