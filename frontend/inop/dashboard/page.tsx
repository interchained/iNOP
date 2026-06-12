'use client';

import { apiUrl, getApiUrl } from '../../../lib/api';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import gsap from 'gsap';
import AddNodeModal from './components/AddNodeModal';
import EditNodeModal from './components/EditNodeModal';
import NodeHealthSparkline from './components/NodeHealthSparkline';
import AnimatedCounter from '../../components/AnimatedCounter';
import AnimatedCard from '../../components/AnimatedCard';
import AnimatedBackground from '../../components/AnimatedBackground';
import ElectricBackground from '../../components/ElectricBackground';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import Footer from '../../components/Footer';
import PointsConfigModal from '../../components/PointsConfigModal';
import LoadingScreen from '../../components/LoadingScreen';
import FlagNodeModal from './components/FlagNodeModal';
import UltimateEliteBadge from '../../components/UltimateEliteBadge';
import Trollbox from '../../components/Trollbox';
import EliteHeaderBadge from '../../components/EliteHeaderBadge';
import UserManagementPanel from '../../components/UserManagementPanel';
import EarningsHistory from '../../components/EarningsHistory';
import Airdrop2FAModal from './components/Airdrop2FAModal';
import PayoutPSBTModal from '../../components/PayoutPSBTModal';
import MobileBottomNav from '../../components/MobileBottomNav';
import Maintenance2FAModal from './components/Maintenance2FAModal';
import CustomizeInviteCodeModal from '../../components/CustomizeInviteCodeModal';
import CrashGameAdminPanel from './components/CrashGameAdminPanel';
import { setupAutoLogout } from '../../utils/auth';

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [nodeFilter, setNodeFilter] = useState<'all' | 'active' | 'inactive' | 'flagged'>('active');
  const [nodeSearchQuery, setNodeSearchQuery] = useState('');
  const logoRef = useRef<HTMLImageElement>(null);
  const [poolAmount, setPoolAmount] = useState('');
  const [updatingPool, setUpdatingPool] = useState(false);
  const [fundingHours, setFundingHours] = useState('12');
  const [updatingFunding, setUpdatingFunding] = useState(false);
  const [pendingRewards, setPendingRewards] = useState<any[]>([]);
  const [referralStats, setReferralStats] = useState<any>(null);
  const [showCustomizeCodeModal, setShowCustomizeCodeModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAddNodeModal, setShowAddNodeModal] = useState(false);
  const [pointsConfig, setPointsConfig] = useState<any>(null);
  const [showPointsConfig, setShowPointsConfig] = useState(false);
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [nodeToFlag, setNodeToFlag] = useState<{ id: string; name: string } | null>(null);
  const [showEditNodeModal, setShowEditNodeModal] = useState(false);
  const [nodeToEdit, setNodeToEdit] = useState<any>(null);
  const [fundingCountdown, setFundingCountdown] = useState({ hours: 12, minutes: 0, seconds: 0 });
  const [subscription, setSubscription] = useState<any>(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [claimingAirdrop, setClaimingAirdrop] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [finishedInvoicesCount, setFinishedInvoicesCount] = useState(0);
  const [subscriptionTiers, setSubscriptionTiers] = useState<any[]>([]);
  const [showPSBTModal, setShowPSBTModal] = useState(false);
  const [psbtData, setPsbtData] = useState<any>(null);
  const [generatingPSBT, setGeneratingPSBT] = useState(false);
  const [broadcastingTx, setBroadcastingTx] = useState(false);
  const [showAirdropPSBTModal, setShowAirdropPSBTModal] = useState(false);
  const [airdropPsbtData, setAirdropPsbtData] = useState<any>(null);
  const [generatingAirdropPSBT, setGeneratingAirdropPSBT] = useState(false);
  const [broadcastingAirdropTx, setBroadcastingAirdropTx] = useState(false);
  const [pendingAirdrops, setPendingAirdrops] = useState<any[]>([]);
  const [showPayout2FAModal, setShowPayout2FAModal] = useState(false);
  const [generatingPayout, setGeneratingPayout] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [maintenanceEstimatedEnd, setMaintenanceEstimatedEnd] = useState('');
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [updatingMaintenance, setUpdatingMaintenance] = useState(false);
  const router = useRouter();

  

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token) {
      router.push('/auth/login');
      return;
    }

    // Setup automatic logout when JWT expires
    const cleanupAutoLogout = setupAutoLogout();

    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      
      // Minimum loading time for animation (3.5 seconds)
      const startTime = Date.now();
      const minLoadingTime = 3500;
      
      const loadAllData = async () => {
        // Load maintenance mode status first for all users
        const maintenanceStatus = await loadMaintenanceMode(token);
        
        // Check if maintenance mode is active and user is not admin/moderator
        if (maintenanceStatus?.enabled && parsedUser.role !== 'super_admin' && parsedUser.role !== 'moderator') {
          router.push('/maintenance');
          return;
        }
        
        await Promise.all([
          loadDashboard(token),
          loadReferralStats(token),
          loadPointsConfig(token),
          loadSubscription(token),
          loadSubscriptionTiers(),
          parsedUser.role === 'super_admin' ? loadPendingRewards(token) : Promise.resolve(),
          parsedUser.role === 'super_admin' ? loadFinishedInvoices(token) : Promise.resolve(),
          parsedUser.role === 'super_admin' ? loadPendingAirdrops(token) : Promise.resolve()
        ]);
        
        // Ensure minimum loading time for animation
        const elapsed = Date.now() - startTime;
        const remaining = minLoadingTime - elapsed;
        if (remaining > 0) {
          setTimeout(() => setLoading(false), remaining);
        } else {
          setLoading(false);
        }
      };
      
      loadAllData();

      // Auto-refresh every 10 seconds for faster maintenance detection
      const interval = setInterval(async () => {
        // Check maintenance mode first and redirect if needed
        const maintenanceStatus = await loadMaintenanceMode(token);
        if (maintenanceStatus?.enabled && parsedUser.role !== 'super_admin' && parsedUser.role !== 'moderator') {
          router.push('/maintenance');
          return;
        }
        
        loadDashboard(token);
        loadReferralStats(token);
        loadPointsConfig(token);
        loadSubscription(token);
        loadSubscriptionTiers();
        if (parsedUser.role === 'super_admin') {
          loadPendingRewards(token);
          loadFinishedInvoices(token);
        }
      }, 10000);

      // Smart refresh on tab visibility change
      const handleVisibilityChange = () => {
        if (!document.hidden && token) {
          loadAllData();
        }
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        clearInterval(interval);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        cleanupAutoLogout(); // Clean up JWT expiration checker
      };
    }
    
    // If no user data, clean up and redirect
    return () => {
      if (typeof cleanupAutoLogout === 'function') {
        cleanupAutoLogout();
      }
    };
  }, []);

  // GSAP Gold Glow Pulse Animation for Logo
  useEffect(() => {
    if (logoRef.current) {
      gsap.to(logoRef.current, {
        filter: 'drop-shadow(0 0 20px rgba(240, 185, 11, 0.8)) drop-shadow(0 0 40px rgba(240, 185, 11, 0.4))',
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut'
      });
    }
  }, []);

  // 🎮 Konami Code Easter Egg (↑ ↑ ↓ ↓ ← → ← → B A)
  useEffect(() => {
    const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
    let konamiIndex = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === konamiCode[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiCode.length) {
          // Konami code completed!
          gsap.to('body', {
            scale: 0,
            rotation: 720,
            duration: 1,
            ease: 'power4.in',
            onComplete: () => router.push('/crash')
          });
          konamiIndex = 0;
        }
      } else {
        konamiIndex = 0;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [router]);

  const loadDashboard = async (token: string) => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/monitoring/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (err) {
      console.error('Failed to load dashboard', err);
    }
  };

  const loadPendingRewards = async (token: string) => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/admin/pending-rewards`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingRewards(response.data);
    } catch (err) {
      console.error('Failed to load pending rewards', err);
    }
  };

  const loadPendingAirdrops = async (token: string) => {
    try {
      const response = await axios.get(apiUrl('/api/subscriptions/admin/airdrops'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingAirdrops(response.data.airdrops || []);
    } catch (err) {
      console.error('Failed to load pending airdrops', err);
    }
  };

  const loadReferralStats = async (token: string) => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/auth/referral-stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReferralStats(response.data);
    } catch (err) {
      console.error('Failed to load referral stats', err);
    }
  };

  const loadPointsConfig = async (token: string) => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/points/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPointsConfig(response.data);
    } catch (err) {
      console.error('Failed to load IGP config', err);
    }
  };

  const loadSubscription = async (token: string) => {
    try {
      const response = await axios.get(apiUrl('/api/subscriptions/my-subscription'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubscription(response.data.subscription);
    } catch (err) {
      console.error('Failed to load subscription', err);
    }
  };

  const loadSubscriptionTiers = async () => {
    try {
      const response = await axios.get(apiUrl('/api/subscriptions/tiers'));
      setSubscriptionTiers(response.data.tiers || []);
    } catch (err) {
      console.error('Failed to load subscription tiers', err);
    }
  };

  const loadFinishedInvoices = async (token: string) => {
    try {
      const response = await axios.get(apiUrl('/api/subscriptions/admin/invoices'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const invoices = response.data.invoices || [];
      const finished = invoices.filter((inv: any) => 
        (inv.payment_status === 'finished' || inv.payment_status === 'confirmed') &&
        inv.status !== 'paid'
      );
      setFinishedInvoicesCount(finished.length);
    } catch (err) {
      console.error('Failed to load finished invoices', err);
    }
  };

  const loadMaintenanceMode = async (token: string) => {
    try {
      // Use public endpoint accessible to all authenticated users
      const response = await axios.get(apiUrl('/api/monitoring/public/maintenance'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMaintenanceMode(response.data.enabled);
      setMaintenanceMessage(response.data.message || '');
      setMaintenanceEstimatedEnd(response.data.estimated_end || '');
      return response.data; // Return the data for checking
    } catch (err) {
      console.error('Failed to load maintenance mode', err);
      return null;
    }
  };

  const handleToggleMaintenance = async (code: string, message: string, estimatedEnd: string) => {
    setUpdatingMaintenance(true);
    const token = localStorage.getItem('token');

    try {
      // Send duration in minutes - backend will calculate the actual end time
      const response = await axios.post(apiUrl('/api/admin/maintenance-mode'), {
        enabled: !maintenanceMode,
        message: message,
        estimated_end: estimatedEnd, // Send as-is (minutes)
        two_factor_code: code
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMaintenanceMode(response.data.enabled);
      setMaintenanceMessage(response.data.message || '');
      setMaintenanceEstimatedEnd(response.data.estimated_end || '');
      setShowMaintenanceModal(false);
      
      alert(
        response.data.enabled 
          ? '✅ Maintenance mode enabled! Users will see the maintenance page.'
          : '✅ Maintenance mode disabled! Platform is now accessible.'
      );
    } catch (err: any) {
      console.error('Failed to toggle maintenance mode', err);
      throw new Error(err.response?.data?.detail || 'Failed to toggle maintenance mode');
    } finally {
      setUpdatingMaintenance(false);
    }
  };

  const handleClaimAirdrop = async () => {
    if (!walletAddress || walletAddress.trim().length < 10) {
      alert('Please enter a valid wallet address');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    // Check if user has 2FA enabled
    try {
      const statusResponse = await axios.get(apiUrl('/api/auth/2fa/status'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!statusResponse.data.enabled) {
        alert('2FA must be enabled before claiming airdrops. Please go to Settings and enable 2FA first.');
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
    const token = localStorage.getItem('token');
    if (!token) return;

    setClaimingAirdrop(true);
    try {
      await axios.post(
        apiUrl('/api/subscriptions/claim-airdrop'),
        { 
          wallet_address: walletAddress,
          totp_code: code
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShow2FAModal(false);
      alert('✅ Daily airdrop claimed successfully! Your IGP will be distributed shortly.');
      setWalletAddress('');
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to claim airdrop';
      if (errorMsg.includes('2FA must be enabled')) {
        alert('2FA must be enabled before claiming airdrops. Redirecting to settings...');
        setShow2FAModal(false);
        router.push('/settings');
      } else {
        throw new Error(errorMsg); // Pass error to modal
      }
    } finally {
      setClaimingAirdrop(false);
    }
  };

  const loadFundingCountdown = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/admin/funding-time`);
      const secondsRemaining = response.data.seconds_remaining;
      
      const hours = Math.floor(secondsRemaining / 3600);
      const minutes = Math.floor((secondsRemaining % 3600) / 60);
      const seconds = Math.floor(secondsRemaining % 60);
      
      setFundingCountdown({ hours, minutes, seconds });
    } catch (err) {
      console.error('Failed to load funding countdown', err);
    }
  };

  // Live countdown timer effect
  useEffect(() => {
    loadFundingCountdown();
    
    const interval = setInterval(() => {
      setFundingCountdown(prev => {
        let { hours, minutes, seconds } = prev;
        
        if (seconds > 0) {
          seconds--;
        } else if (minutes > 0) {
          minutes--;
          seconds = 59;
        } else if (hours > 0) {
          hours--;
          minutes = 59;
          seconds = 59;
        } else {
          // Reload from server when countdown reaches 0
          loadFundingCountdown();
          return prev;
        }
        
        return { hours, minutes, seconds };
      });
    }, 1000);
    
    // Refresh from server every 5 minutes
    const refreshInterval = setInterval(loadFundingCountdown, 300000);
    
    return () => {
      clearInterval(interval);
      clearInterval(refreshInterval);
    };
  }, []);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleUpdatePool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poolAmount || parseFloat(poolAmount) <= 0) return;

    setUpdatingPool(true);
    const token = localStorage.getItem('token');

    try {
      await axios.post(`${getApiUrl()}/api/admin/pool-balance`, null, {
        params: { total_pool: parseFloat(poolAmount) },
        headers: { Authorization: `Bearer ${token}` }
      });

      setPoolAmount('');
      loadDashboard(token!);
      alert('Pool balance updated successfully!');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update pool balance');
    } finally {
      setUpdatingPool(false);
    }
  };

  const handleUpdateFundingTime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fundingHours || parseFloat(fundingHours) <= 0) return;

    setUpdatingFunding(true);
    const token = localStorage.getItem('token');

    try {
      await axios.post(apiUrl('/api/admin/funding-time'), null, {
        params: { hours: parseFloat(fundingHours) },
        headers: { Authorization: `Bearer ${token}` }
      });

      loadFundingCountdown();
      alert(`Funding time updated! Next funding in ${fundingHours} hours.`);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update funding time');
    } finally {
      setUpdatingFunding(false);
    }
  };

  const handleExportCSV = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(apiUrl('/api/admin/export-payouts'), {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      // Create blob with explicit CSV type
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      
      // Try to download
      const link = document.createElement('a');
      link.href = url;
      const filename = `payouts_${new Date().toISOString().slice(0,10)}.csv`;
      link.setAttribute('download', filename);
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      
      // Also open in new tab as fallback (works better in iframes)
      setTimeout(() => {
        window.open(url, '_blank');
      }, 100);
      
      // Cleanup
      setTimeout(() => {
        link.remove();
        window.URL.revokeObjectURL(url);
      }, 1000);
      
      alert(`✅ CSV generated!\n\nIf download didn't start:\n• Check your downloads folder\n• A new tab opened with the CSV - you can save it from there\n• Right-click the tab and "Save as"`);
    } catch (err: any) {
      console.error('Export error:', err);
      alert(err.response?.data?.detail || 'Failed to export CSV');
    }
  };

  const handleResetPoints = async () => {
    const confirmed = window.confirm(
      '⚠️ RESET ALL IGP TO ZERO?\n\n' +
      'This will reset all node points to 0 for a new payout cycle.\n\n' +
      'Make sure you have exported the CSV first!\n\n' +
      'Continue with reset?'
    );
    
    if (!confirmed) return;

    const token = localStorage.getItem('token');
    try {
      const response = await axios.post(apiUrl('/api/admin/reset-points'), null, {
        headers: { Authorization: `Bearer ${token}` }
      });

      loadDashboard(token!);
      alert(`✅ ${response.data.message}\n\nAll IGP have been reset to 0. New payout cycle started!`);
    } catch (err: any) {
      console.error('Reset error:', err);
      alert(err.response?.data?.detail || 'Failed to reset IGP');
    }
  };

  const handleGeneratePSBT = async () => {
    if (pendingRewards.length === 0) {
      alert('No pending rewards to process');
      return;
    }

    const token = localStorage.getItem('token');
    
    // Check if user has 2FA enabled
    try {
      const statusResponse = await axios.get(apiUrl('/api/auth/2fa/status'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!statusResponse.data.enabled) {
        alert('⚠️ 2FA Required\n\nYou must enable 2FA to generate payout transactions.\n\nPlease go to Settings to set up 2FA first.');
        router.push('/settings');
        return;
      }
      
      // Show 2FA modal
      setShowPayout2FAModal(true);
    } catch (err) {
      alert('Failed to check 2FA status');
    }
  };

  const handleVerifiedPayout2FA = async (code: string) => {
    setGeneratingPayout(true);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(apiUrl('/api/payouts/generate-psbt'), 
        { totp_code: code },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setShowPayout2FAModal(false);
      setPsbtData(response.data);
      setShowPSBTModal(true);
    } catch (err: any) {
      console.error('PSBT generation error:', err);
      setGeneratingPayout(false);
      throw new Error(err.response?.data?.detail || 'Failed to generate payout transaction');
    } finally {
      setGeneratingPayout(false);
    }
  };

  const handleBroadcastTransaction = async () => {
    if (!psbtData) return;

    setBroadcastingTx(true);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(apiUrl('/api/payouts/broadcast'), {
        transaction_hex: psbtData.transaction_hex
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setShowPSBTModal(false);
      setPsbtData(null);
      alert(`✅ Transaction Broadcasted Successfully!\n\nTransaction ID: ${response.data.transaction_id}\n\nPlease verify on the blockchain explorer before marking as paid.`);
      
      loadPendingRewards(token!);
    } catch (err: any) {
      console.error('Broadcast error:', err);
      alert(err.response?.data?.detail || 'Failed to broadcast transaction');
    } finally {
      setBroadcastingTx(false);
    }
  };

  const handleGenerateAirdropPSBT = async () => {
    if (pendingAirdrops.length === 0) {
      alert('No pending airdrops to process');
      return;
    }

    setGeneratingAirdropPSBT(true);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(apiUrl('/api/subscriptions/admin/airdrops/generate-psbt'), null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setAirdropPsbtData(response.data);
      setShowAirdropPSBTModal(true);
    } catch (err: any) {
      console.error('Airdrop PSBT generation error:', err);
      alert(err.response?.data?.detail || 'Failed to generate airdrop transaction');
    } finally {
      setGeneratingAirdropPSBT(false);
    }
  };

  const handleBroadcastAirdropTransaction = async () => {
    if (!airdropPsbtData) return;

    setBroadcastingAirdropTx(true);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(apiUrl('/api/subscriptions/admin/airdrops/broadcast'), {
        transaction_hex: airdropPsbtData.transaction_hex
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setShowAirdropPSBTModal(false);
      setAirdropPsbtData(null);
      alert(`✅ Airdrop Transaction Broadcasted Successfully!\n\nTransaction ID: ${response.data.transaction_id}\n\n${response.data.message}`);
      
      loadPendingAirdrops(token!);
    } catch (err: any) {
      console.error('Airdrop broadcast error:', err);
      alert(err.response?.data?.detail || 'Failed to broadcast airdrop transaction');
    } finally {
      setBroadcastingAirdropTx(false);
    }
  };

  const handleEditNode = (node: any) => {
    setNodeToEdit(node);
    setShowEditNodeModal(true);
  };

  const handleFlagNode = (nodeId: string, nodeName: string) => {
    setNodeToFlag({ id: nodeId, name: nodeName });
    setShowFlagModal(true);
  };

  const confirmFlagNode = async (reason: string) => {
    if (!nodeToFlag) return;

    const token = localStorage.getItem('token');
    try {
      await axios.post(apiUrl(`/api/admin/nodes/${nodeToFlag.id}/flag`), null, {
        headers: { Authorization: `Bearer ${token}` },
        params: { reason }
      });
      
      loadDashboard(token!);
      alert(`Node ${nodeToFlag.name} has been flagged and excluded from payouts.`);
      setShowFlagModal(false);
      setNodeToFlag(null);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to flag node');
    }
  };

  const handleUnflagNode = async (nodeId: string, nodeName: string) => {
    const token = localStorage.getItem('token');
    try {
      await axios.post(apiUrl(`/api/admin/nodes/${nodeId}/unflag`), null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      loadDashboard(token!);
      alert(`Node ${nodeName} has been unflagged and included in payouts.`);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to unflag node');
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
    <div className="min-h-screen p-4 md:p-6 relative">
      <AnimatedBackground />
      <ElectricBackground />
      <AnimatedPatternBackground />
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Premium Node Operators Protocol Header */}
        <AnimatedCard delay={0} direction="down" className="mining-header mb-6">
          <div className="flex flex-col gap-4">
            {/* Logo and Title Row - Always on top on mobile */}
            <div className="flex items-center gap-3 justify-center md:justify-start">
              <button onClick={() => router.push('/hub')} className="cursor-pointer transition-transform hover:scale-110 bg-transparent border-0 outline-none p-0" style={{ background: 'transparent', padding: 0, border: 'none' }}>
                <img 
                  ref={logoRef}
                  src="/images/interchained-logo.png" 
                  alt="Interchained Logo" 
                  className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 object-contain"
                  style={{ 
                    imageRendering: 'crisp-edges',
                    background: 'transparent',
                    border: 'none'
                  }}
                />
              </button>
              <div className="text-center md:text-left">
                <h1 className="text-xl sm:text-2xl md:text-4xl font-bold gradient-text mb-1 hover:scale-105 transition-transform">
                  Interchained Node Operators Protocol
                </h1>
                <p className="text-gray-400 text-xs sm:text-sm md:text-base">Professional Blockchain Infrastructure</p>
              </div>
            </div>

            {/* User Info and Buttons Row */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 md:gap-3 w-full md:w-auto md:ml-auto">
              <button 
                onClick={() => router.push('/settings')}
                className="stat-card p-3 text-center md:text-right hover-lift cursor-pointer transition-all hover:border-yellow-500/50"
              >
                <p className="text-xs text-gray-400">Operator</p>
                <p className="text-sm font-semibold text-yellow-500">{user?.username}</p>
                <p className="text-xs text-gray-300 uppercase">{user?.role?.replace('_', ' ')}</p>
              </button>
              {subscription && subscription.is_active && user && (() => {
                const currentTier = subscriptionTiers.find((t: any) => t.id === subscription.tier_id);
                return (
                  <EliteHeaderBadge 
                    username={user.username}
                    tierName={subscription.tier_name}
                    expiresAt={subscription.end_date}
                    pointsBoost={currentTier?.points_boost_percentage || 5}
                    airdropAmount={subscription.daily_airdrop_amount || 0}
                    currentNodes={stats?.nodes?.length || 0}
                    maxNodes={currentTier?.max_nodes || subscription?.max_nodes || 999}
                    subscriptionId={subscription.id}
                  />
                );
              })()}
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => router.push('/subscription')}
                  className="mining-btn px-4 py-2 hover:scale-105 transition-transform"
                >
                  {subscription && subscription.is_active ? '⭐ Premium Active' : '💎 Get Premium'}
                </button>
                <a
                  href="https://vwap.interchained.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mining-btn px-4 py-2 flex items-center justify-center gap-2 hover:scale-105 transition-transform"
                >
                  <span>📊</span>
                  <span>VWAP CHARTS</span>
                </a>
                <button
                  onClick={() => router.push('/docs/node-setup')}
                  className="mining-btn px-4 py-2 flex items-center justify-center gap-2 hover:scale-105 transition-transform"
                >
                  <span>📚</span>
                  <span>NODE DOCS</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="mining-btn-secondary px-4 py-2 hover:scale-105 transition-transform"
                >
                  🚪 Logout
                </button>
              </div>
            </div>
          </div>
        </AnimatedCard>

        {/* Ultimate Elite Badge - Premium Members Only */}
        {/* {subscription && subscription.is_active && (
          <AnimatedCard delay={0.05} direction="up" className="mb-6">
            <UltimateEliteBadge 
              tierName={subscription.tier_name}
              expiresAt={subscription.end_date}
              subscriptionId={subscription.id}
            />
          </AnimatedCard>
        )} */}

        {/* Trollbox - Community Chat */}
        {user && (
          <AnimatedCard delay={0.06} direction="up" className="mb-6">
            <Trollbox 
              token={localStorage.getItem('token') || ''} 
              currentUser={user.username}
              userRole={user.role}
            />
          </AnimatedCard>
        )}

        {/* Stats Grid - Mobile Responsive with Animations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6">
          <AnimatedCard delay={0.1} direction="up" className="stat-card hover-lift text-center">
            <span className="text-3xl md:text-4xl animate-bounce-slow block mb-2">💎</span>
            <p className="text-gray-400 text-xs md:text-sm mb-1">Total IGP</p>
            <p className="text-2xl md:text-3xl font-bold text-yellow-500">
              <AnimatedCounter value={stats?.total_points || 0} decimals={2} />
            </p>
          </AnimatedCard>

          <AnimatedCard delay={0.2} direction="up" className="stat-card hover-lift text-center">
            <span className="text-3xl md:text-4xl block mb-2">⚡</span>
            <p className="text-gray-400 text-xs md:text-sm mb-1">Hourly Rate</p>
            <p className="text-xl md:text-2xl font-bold text-blue-500">
              ~<AnimatedCounter value={(() => {
                if (!stats?.nodes || !pointsConfig) return 0;
                
                let totalHourlyRate = 0;
                
                stats.nodes.forEach((nodeData: any) => {
                  if (nodeData.node.flagged) return;
                  
                  const status = nodeData.status;
                  if (!status || !status.p2p_online) return;
                  
                  // P2P-only points calculation
                  const nodePoints = pointsConfig.points_per_hour || 0;
                  totalHourlyRate += nodePoints;
                });
                
                return totalHourlyRate;
              })()} decimals={0} /> <span className="text-sm text-gray-400">IGP/hr</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              My Nodes
            </p>
          </AnimatedCard>

          <AnimatedCard delay={0.3} direction="up" className="stat-card hover-lift text-center">
            <span className="text-3xl md:text-4xl animate-float block mb-2">💰</span>
            <p className="text-gray-400 text-xs md:text-sm mb-1">Pending Reward</p>
            <p className="text-2xl md:text-3xl font-bold text-green-500">
              <AnimatedCounter 
                value={stats?.pending_reward || 0} 
                decimals={2} 
                duration={2}
              />
            </p>
            <p className="text-xs text-gray-500 mt-1">Updates every 30s</p>
          </AnimatedCard>

          <AnimatedCard delay={0.4} direction="up" className="stat-card hover-lift text-center">
            <span className="text-3xl md:text-4xl block mb-2">🏦</span>
            <p className="text-gray-400 text-xs md:text-sm mb-1">Pool Balance</p>
            <p className="text-2xl md:text-3xl font-bold text-green-500">
              {stats?.pool_balance?.total_pool ? (
                <AnimatedCounter value={stats.pool_balance.total_pool} decimals={2} />
              ) : 'Not Set'}
            </p>
          </AnimatedCard>
        </div>

        {/* Daily Airdrop Claim - Premium Members Only */}
        <AnimatedCard delay={0.45} direction="up" className="mining-card mb-6">
          <div className="binance-card-header">
            <h2 className="text-lg md:text-xl font-bold">🎁 Daily Airdrop</h2>
          </div>
          <div className="p-4 md:p-6">
            {subscription && subscription.is_active ? (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-3 mb-4">
                  <span className="text-3xl">⭐</span>
                  <div className="text-center">
                    <p className="text-green-500 font-bold">Premium Member</p>
                    <p className="text-sm text-gray-400">
                      Claim your daily airdrop - Tier: <span className="text-yellow-500">{subscription.tier_name}</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-4 max-w-2xl mx-auto">
                  <div className="w-full">
                    <label className="block text-sm text-gray-400 mb-2 text-center">Wallet Address</label>
                    <input
                      type="text"
                      value={walletAddress}
                      onChange={(e) => setWalletAddress(e.target.value)}
                      placeholder="Enter your cryptocurrency wallet address"
                      className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-yellow-500 focus:outline-none transition-colors text-center"
                    />
                    <p className="text-xs text-gray-500 mt-1 text-center">
                      Your wallet address for receiving airdrop payments
                    </p>
                  </div>
                  <div className="w-full max-w-sm">
                    <button
                      onClick={handleClaimAirdrop}
                      disabled={claimingAirdrop || !walletAddress}
                      className="mining-btn w-full py-3 disabled:opacity-50"
                    >
                      {claimingAirdrop ? 'Claiming...' : 'Claim Daily Airdrop'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <span className="text-5xl mb-4 block">💎</span>
                <p className="text-lg text-gray-300 mb-2">Premium Feature</p>
                <p className="text-sm text-gray-400 mb-6">
                  Subscribe to Premium to unlock daily airdrops, +5% IGP boost, and priority support
                </p>
                <button
                  onClick={() => router.push('/subscription')}
                  className="mining-btn px-6 py-3"
                >
                  View Premium Plans
                </button>
              </div>
            )}
          </div>
        </AnimatedCard>

        {/* Rewards Info */}
        <div className="space-y-4 md:space-y-6 mb-6">
          {/* Row 1: Next Funding + Next Payout - Side by Side, Centered */}
          <div className="grid grid-cols-2 gap-4 md:gap-6 max-w-3xl mx-auto">
            {/* Next Funding Countdown Card */}
            <AnimatedCard delay={0.5} direction="left" className="mining-card p-6 hover-lift">
              <div className="flex flex-col items-center justify-center h-full min-h-[180px] py-4">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <span className="text-3xl pulse-icon">⏳</span>
                  <p className="text-gray-400 text-sm">Next Funding</p>
                </div>
                <div className="text-2xl md:text-3xl font-bold mb-5 flex items-center justify-center">
                  <span className="text-yellow-500">{String(fundingCountdown.hours).padStart(2, '0')}</span>
                  <span className="text-gray-500">:</span>
                  <span className="text-blue-500">{String(fundingCountdown.minutes).padStart(2, '0')}</span>
                  <span className="text-gray-500">:</span>
                  <span className="text-purple-500 animate-pulse">{String(fundingCountdown.seconds).padStart(2, '0')}</span>
                </div>
                <div className="flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-yellow-500/10 via-blue-500/10 to-purple-500/10 rounded-lg">
                  <div className="w-2 h-2 rounded-full bg-gradient-to-r from-yellow-500 to-purple-500 pulse-icon"></div>
                  <p className="text-xs text-gray-400">Live countdown</p>
                </div>
              </div>
            </AnimatedCard>

            {/* Next Payout Card */}
            <AnimatedCard delay={0.55} direction="up" className="mining-card p-6 hover-lift">
            <div className="flex flex-col items-center justify-center h-full min-h-[180px] py-4">
              <div className="flex items-center justify-center gap-2 mb-4">
                <span className="text-3xl pulse-icon">⏰</span>
                <p className="text-gray-400 text-sm">Next Payout</p>
              </div>
              <p className="text-2xl md:text-3xl font-bold text-orange-500 mb-5">
                {stats?.payout_cycle?.hours_remaining ? (
                  <>
                    <AnimatedCounter value={stats.payout_cycle.hours_remaining} decimals={1} />h
                  </>
                ) : 'N/A'}
              </p>
              <div className="flex items-center justify-center gap-2 px-3 py-2 bg-orange-500 bg-opacity-10 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></div>
                <p className="text-xs text-gray-400">24-hour cycle</p>
              </div>
            </div>
            </AnimatedCard>
          </div>

          {/* Row 2: IGP Distribution Model - Full Width */}
          <AnimatedCard delay={0.6} direction="right" className="mining-card p-4 md:p-6 hover-lift">
            <div className="flex justify-center items-center mb-4">
              <p className="text-gray-400 text-sm mr-2">IGP Distribution Model</p>
              <span className="text-3xl">📊</span>
            </div>
            {pointsConfig ? (
              <div className="space-y-3 max-w-4xl mx-auto">
                <div className="bg-yellow-500/10 p-3 rounded-lg text-center">
                  <p className="text-yellow-500 font-bold text-2xl">{pointsConfig.points_per_hour || 0} IGP/hr</p>
                  <p className="text-xs text-gray-400 mt-1">Per active P2P node</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-gray-800/50 p-3 rounded-lg border border-green-500/20 text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <div className="w-3 h-3 rounded-full bg-green-500 pulse-icon"></div>
                      <p className="text-green-500 font-semibold">Uptime Bonus</p>
                    </div>
                    <p className="text-lg font-bold text-white">{pointsConfig.breakdown?.uptime_bonus?.enabled ? 'Enabled ✓' : 'Disabled'}</p>
                    <p className="text-xs text-gray-400 mt-1">Rewards consistent uptime</p>
                  </div>
                  <div className="bg-gray-800/50 p-3 rounded-lg border border-cyan-500/20 text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <div className="w-3 h-3 rounded-full bg-cyan-500 pulse-icon"></div>
                      <p className="text-cyan-500 font-semibold">Subscription Boost</p>
                    </div>
                    <p className="text-lg font-bold text-white">
                      {subscriptionTiers.length > 0 
                        ? `up to +${Math.max(...subscriptionTiers.map(t => t.points_boost_percentage || 0))}%`
                        : '+5%'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Premium tiers only</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-gray-400 text-sm">Loading configuration...</p>
            )}
          </AnimatedCard>
        </div>

        {/* Your Nodes - Mobile Responsive */}
        <div className="mining-card mb-6">
          <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <h2 className="text-lg md:text-xl font-bold">
              🖥️ {user?.role === 'super_admin' || user?.role === 'moderator' ? 'Network Nodes' : 'Your Nodes'}
            </h2>
            <button
              onClick={() => setShowAddNodeModal(true)}
              className="mining-btn px-4 py-2 flex items-center gap-2 w-full sm:w-auto justify-center"
            >
              <span className="text-xl">+</span> Add Node
            </button>
          </div>

          {/* Admin/Moderator Tabs */}
          {(user?.role === 'super_admin' || user?.role === 'moderator') && (
            <div className="px-4 pt-4 border-b border-gray-700/50">
              <div className="flex gap-2 overflow-x-auto pb-2">
                <button
                  onClick={() => setNodeFilter('all')}
                  className={`px-4 py-2 rounded-t-lg font-semibold text-sm transition-all whitespace-nowrap ${
                    nodeFilter === 'all'
                      ? 'bg-yellow-500/20 text-yellow-400 border-b-2 border-yellow-500'
                      : 'bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-gray-300'
                  }`}
                >
                  All ({stats?.nodes?.length || 0})
                </button>
                <button
                  onClick={() => setNodeFilter('active')}
                  className={`px-4 py-2 rounded-t-lg font-semibold text-sm transition-all whitespace-nowrap ${
                    nodeFilter === 'active'
                      ? 'bg-green-500/20 text-green-400 border-b-2 border-green-500'
                      : 'bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-gray-300'
                  }`}
                >
                  Active ({stats?.nodes?.filter((n: any) => n.status?.is_active && !n.node.flagged).length || 0})
                </button>
                <button
                  onClick={() => setNodeFilter('inactive')}
                  className={`px-4 py-2 rounded-t-lg font-semibold text-sm transition-all whitespace-nowrap ${
                    nodeFilter === 'inactive'
                      ? 'bg-red-500/20 text-red-400 border-b-2 border-red-500'
                      : 'bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-gray-300'
                  }`}
                >
                  Inactive ({stats?.nodes?.filter((n: any) => !n.status?.is_active && !n.node.flagged).length || 0})
                </button>
                <button
                  onClick={() => setNodeFilter('flagged')}
                  className={`px-4 py-2 rounded-t-lg font-semibold text-sm transition-all whitespace-nowrap ${
                    nodeFilter === 'flagged'
                      ? 'bg-orange-500/20 text-orange-400 border-b-2 border-orange-500'
                      : 'bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-gray-300'
                  }`}
                >
                  Flagged ({stats?.nodes?.filter((n: any) => n.node.flagged).length || 0})
                </button>
              </div>
            </div>
          )}

          {/* Admin/Moderator Search */}
          {(user?.role === 'super_admin' || user?.role === 'moderator') && (
            <div className="px-4 pt-4">
              <div className="relative">
                <input
                  type="text"
                  value={nodeSearchQuery}
                  onChange={(e) => setNodeSearchQuery(e.target.value)}
                  placeholder="🔍 Search by username or email..."
                  className="binance-input w-full"
                />
                {nodeSearchQuery && (
                  <button
                    onClick={() => setNodeSearchQuery('')}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="p-4 md:p-6">
            {stats?.nodes && stats.nodes.filter((item: any) => {
              // Apply status filter
              let passesFilter = true;
              if (user?.role === 'super_admin' || user?.role === 'moderator') {
                if (nodeFilter === 'active') passesFilter = item.status?.is_active && !item.node.flagged;
                else if (nodeFilter === 'inactive') passesFilter = !item.status?.is_active && !item.node.flagged;
                else if (nodeFilter === 'flagged') passesFilter = item.node.flagged;
              }
              
              // Apply search filter (for admins/moderators only)
              if ((user?.role === 'super_admin' || user?.role === 'moderator') && nodeSearchQuery.trim()) {
                const query = nodeSearchQuery.toLowerCase();
                const username = (item.node.operator_username || '').toLowerCase();
                const email = (item.operator_email || '').toLowerCase();
                const matchesSearch = username.includes(query) || email.includes(query);
                return passesFilter && matchesSearch;
              }
              
              return passesFilter;
            }).length > 0 ? (
              <div className="space-y-3 md:space-y-4">
                {stats.nodes.filter((item: any) => {
                  // Apply status filter
                  let passesFilter = true;
                  if (user?.role === 'super_admin' || user?.role === 'moderator') {
                    if (nodeFilter === 'active') passesFilter = item.status?.is_active && !item.node.flagged;
                    else if (nodeFilter === 'inactive') passesFilter = !item.status?.is_active && !item.node.flagged;
                    else if (nodeFilter === 'flagged') passesFilter = item.node.flagged;
                  }
                  
                  // Apply search filter (for admins/moderators only)
                  if ((user?.role === 'super_admin' || user?.role === 'moderator') && nodeSearchQuery.trim()) {
                    const query = nodeSearchQuery.toLowerCase();
                    const username = (item.node.operator_username || '').toLowerCase();
                    const email = (item.operator_email || '').toLowerCase();
                    const matchesSearch = username.includes(query) || email.includes(query);
                    return passesFilter && matchesSearch;
                  }
                  
                  return passesFilter;
                }).map((item: any, index: number) => (
                  <div key={index} className="node-card p-4 md:p-6 overflow-visible">
                    {/* Admin/Moderator: Show operator info */}
                    {(user?.role === 'super_admin' || user?.role === 'moderator') && (
                      <div className="mb-3 pb-3 border-b border-gray-700/50">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500 font-medium">Operator:</span>
                            <span className="text-sm font-bold text-yellow-400">@{item.node.operator_username}</span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                              item.operator_tier === 'VIP' ? 'bg-gradient-to-r from-yellow-500/20 to-pink-500/20 text-yellow-400 border border-yellow-500/50' :
                              item.operator_tier === 'Premium' ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 border border-cyan-500/50' :
                              item.operator_tier === 'Starter' ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 text-green-400 border border-green-500/50' :
                              'bg-gray-700/30 text-gray-400 border border-gray-600/50'
                            }`}>
                              {item.operator_tier || 'Free'}
                            </span>
                            <span className="px-2 py-1 bg-purple-500/10 text-purple-400 border border-purple-500/30 rounded text-xs font-mono">
                              ID: {item.node.id.substring(0, 8)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-start mb-3 gap-2 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-bold text-base md:text-lg truncate">{item.node.node_name}</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wider ${
                            item.status?.is_active 
                              ? 'bg-green-500/20 text-green-400 border border-green-500/50' 
                              : 'bg-red-500/20 text-red-400 border border-red-500/50'
                          }`}>
                            {item.status?.is_active ? '✓ ACTIVE' : '✗ INACTIVE'}
                          </span>
                        </div>
                        <p className="text-xs md:text-sm text-gray-400 truncate">
                          {item.node.p2p_host}:{item.node.p2p_port}
                        </p>
                      </div>
                      <div className="flex gap-2 items-center flex-wrap">
                        <span className={`status-badge ${item.status?.p2p_online ? 'status-online' : 'status-offline'}`}>
                          {item.status?.p2p_online ? '● Online' : '○ Offline'}
                        </span>
                        {item.status?.is_synced && (
                          <span className="status-badge status-online">
                            ✓ Synced
                          </span>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEditNode(item.node); }}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-colors whitespace-nowrap"
                          style={{ zIndex: 1000 }}
                        >
                          ✏️ Edit
                        </button>
                        {(user?.role === 'super_admin' || user?.role === 'moderator') && (
                          item.node.flagged ? (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleUnflagNode(item.node.id, item.node.node_name); }}
                              className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium transition-colors whitespace-nowrap"
                              style={{ zIndex: 1000 }}
                            >
                              ✅ Unflag
                            </button>
                          ) : (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleFlagNode(item.node.id, item.node.node_name); }}
                              className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-medium transition-colors whitespace-nowrap"
                              style={{ zIndex: 1000 }}
                            >
                              🚫 Flag
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {/* Node Intel Details */}
                    {!item.status?.is_active && (
                      <div className="mb-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                        <p className="text-xs text-red-400 font-semibold mb-1">⚠️ INACTIVE STATUS - NOT EARNING</p>
                        <p className="text-xs text-gray-400">
                          P2P service is unreachable. Node must be online to earn rewards.
                        </p>
                      </div>
                    )}
                    {item.status?.is_active && (
                      <div className="mb-3 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                          <p className="text-xs text-green-400 font-semibold">✓ ACTIVE & EARNING IGP</p>
                        </div>
                        <p className="text-xs text-gray-400">
                          P2P online
                          {item.status?.is_synced ? ' • Synced' : ' • Syncing'}
                          {item.status?.node_height ? ` • Height: ${item.status.node_height.toLocaleString()}` : ''}
                        </p>
                      </div>
                    )}

                    {/* Uptime Heartbeat Sparkline */}
                    <div className="mb-3">
                      <div className="p-2 bg-black bg-opacity-30 rounded-lg">
                        <p className="text-xs text-gray-400 mb-1">Uptime Heartbeat (Last Hour)</p>
                        <NodeHealthSparkline 
                          data={item.uptime_heartbeat?.p2p || []} 
                          type="p2p"
                        />
                      </div>
                    </div>

                    {item.IGP && (
                      <div className="flex justify-between text-xs md:text-sm border-t border-gray-700 pt-3">
                        <div>
                          <p className="text-gray-400 mb-1">Total IGP Earned</p>
                          <p className="font-bold text-2xl text-green-500">{item.IGP.total_points.toFixed(2)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-gray-400 mb-1">Uptime Bonus</p>
                          <p className="font-bold text-lg text-yellow-500">+{item.IGP.uptime_bonus?.toFixed(2) || '0.00'}</p>
                        </div>
                      </div>
                    )}

                    {/* Flagged Node Warning */}
                    {item.node.flagged && (
                      <div className="mt-3 pt-3 border-t border-gray-700">
                        <div className="p-2 bg-red-500 bg-opacity-20 border border-red-500 rounded text-xs text-red-400">
                          ⚠️ Flagged: {item.node.flagged_reason || 'No reason provided'}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 md:py-12">
                <span className="text-6xl mb-4 block">🖥️</span>
                <p className="text-gray-400 mb-4">No nodes registered yet</p>
                <button
                  onClick={() => setShowAddNodeModal(true)}
                  className="mining-btn px-6 py-2"
                >
                  🚀 Register Your First Node
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Earnings History - For all users */}
        {user && (
          <AnimatedCard delay={0.07} direction="up" className="mb-6">
            <EarningsHistory />
          </AnimatedCard>
        )}

        {/* Referral Program - Mobile Responsive */}
        {referralStats && (
          <div className="mining-card mb-6">
            <div className="binance-card-header flex justify-between items-center">
              <h2 className="text-lg md:text-xl font-bold">🎁 Referral Program</h2>
            </div>
            <div className="p-4 md:p-6 space-y-4">
              <div className="flex justify-center gap-3 md:gap-4">
                <div className="stat-card text-center p-3 w-full max-w-[25%]">
                  <p className="text-gray-400 text-xs mb-1">Your Invite Code</p>
                  <p className="text-xl md:text-2xl font-bold text-yellow-500 font-mono">
                    {referralStats.invite_code}
                  </p>
                  {!referralStats.invite_code_customized && (
                    <button
                      onClick={() => setShowCustomizeCodeModal(true)}
                      className="mt-2 text-xs text-blue-400 hover:text-blue-300 underline"
                    >
                      ✨ Customize
                    </button>
                  )}
                </div>
                <div className="stat-card text-center p-3 w-full max-w-[25%]">
                  <p className="text-gray-400 text-xs mb-1">Total Referrals</p>
                  <p className="text-xl md:text-2xl font-bold text-green-500">
                    {referralStats.total_referrals}
                  </p>
                </div>
                <div className="stat-card text-center p-3 w-full max-w-[25%]">
                  <p className="text-gray-400 text-xs mb-1">Active Referrals</p>
                  <p className="text-xl md:text-2xl font-bold text-blue-500">
                    {referralStats.active_referrals}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  📤 Share your referral link
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={referralStats.referral_link}
                    readOnly
                    className="mining-input flex-1 font-mono text-xs md:text-sm"
                  />
                  <button
                    onClick={() => copyToClipboard(referralStats.referral_link)}
                    className="mining-btn whitespace-nowrap"
                  >
                    {copied ? '✅ Copied!' : '📋 Copy Link'}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Earn rewards when your referrals join the pool
                </p>
              </div>

              {referralStats.referred_users.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-300 mb-2">Your Referrals ({referralStats.referred_users.length}):</p>
                  <div className="flex flex-wrap gap-2">
                    {referralStats.referred_users.map((username: string, index: number) => (
                      <span key={index} className="px-3 py-1 stat-card text-xs md:text-sm text-gray-300">
                        {username}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Admin Panel - Mobile Responsive */}
        {user?.role === 'super_admin' && (
          <div className="space-y-4 md:space-y-6 mb-6">
            <div className="mining-card">
              <div className="binance-card-header">
                <h2 className="text-lg md:text-xl font-bold">🔧 Admin: Pool Balance</h2>
              </div>
              <div className="p-4 md:p-6">
                <form onSubmit={handleUpdatePool} className="flex flex-col sm:flex-row gap-3 md:gap-4 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-2 text-gray-300">
                      Total Pool Amount
                    </label>
                    <input
                      type="number"
                      step="0.00000001"
                      value={poolAmount}
                      onChange={(e) => setPoolAmount(e.target.value)}
                      className="mining-input w-full"
                      placeholder="Enter pool amount (e.g., 10000)"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={updatingPool}
                    className="mining-btn px-6 py-2 disabled:opacity-50"
                  >
                    {updatingPool ? '⏳ Updating...' : '💰 Update Pool'}
                  </button>
                </form>
              </div>
            </div>

            <div className="mining-card">
              <div className="binance-card-header">
                <h2 className="text-lg md:text-xl font-bold">⏰ Admin: Next Funding Time</h2>
              </div>
              <div className="p-4 md:p-6">
                <form onSubmit={handleUpdateFundingTime} className="flex flex-col sm:flex-row gap-3 md:gap-4 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-2 text-gray-300">
                      Hours Until Next Funding
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={fundingHours}
                      onChange={(e) => setFundingHours(e.target.value)}
                      className="mining-input w-full"
                      placeholder="Enter hours (e.g., 12)"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={updatingFunding}
                    className="mining-btn px-6 py-2 disabled:opacity-50"
                  >
                    {updatingFunding ? '⏳ Updating...' : '⏰ Set Funding Time'}
                  </button>
                </form>
                <p className="text-xs text-gray-400 mt-3">
                  💡 Current countdown: <span className="text-yellow-500">{fundingCountdown.hours}h</span> <span className="text-blue-500">{fundingCountdown.minutes}m</span> <span className="text-purple-500">{fundingCountdown.seconds}s</span>
                </p>
              </div>
            </div>

            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">⚙️ IGP Configuration</h2>
                <button
                  onClick={() => setShowPointsConfig(true)}
                  className="mining-btn px-4 py-2 w-full sm:w-auto"
                >
                  🔧 Configure IGP
                </button>
              </div>
              <div className="p-4 md:p-6">
                {pointsConfig ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="stat-card p-3">
                      <p className="text-gray-400 text-xs mb-1">IGP Rate (P2P Online)</p>
                      <p className="text-xl font-bold gradient-text">{pointsConfig.points_per_hour || 0} IGP/hr</p>
                    </div>
                    <div className="stat-card p-3">
                      <p className="text-gray-400 text-xs mb-1">Uptime Bonus</p>
                      <p className="text-xl font-bold text-green-500">{pointsConfig.breakdown?.uptime_bonus?.enabled ? 'Enabled' : 'Disabled'}</p>
                    </div>
                    <div className="stat-card p-3">
                      <p className="text-gray-400 text-xs mb-1">Referral Bonus</p>
                      <p className="text-xl font-bold text-yellow-500">{pointsConfig.referral_bonus_percentage || 10}%</p>
                    </div>
                    <div className="stat-card p-3">
                      <p className="text-gray-400 text-xs mb-1">Premium Boost</p>
                      <p className="text-xl font-bold text-cyan-500">+5%</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-400">Loading configuration...</p>
                )}
              </div>
            </div>

            {/* Blog Management Card */}
            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">📝 Blog Management</h2>
                <Link
                  href="/admin/blog"
                  className="mining-btn px-4 py-2 w-full sm:w-auto flex items-center justify-center gap-2"
                  style={{
                    backgroundImage: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    boxShadow: '0 4px 20px rgba(245, 158, 11, 0.3)'
                  }}
                >
                  <span>🤖</span>
                  <span>Manage Blog & AI Generator</span>
                </Link>
              </div>
              <div className="p-4 md:p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="stat-card p-4">
                    <p className="text-gray-400 text-xs mb-2">AI Content Generation</p>
                    <p className="text-xl font-bold gradient-text">Gemini 2.0 Flash</p>
                  </div>
                  <div className="stat-card p-4">
                    <p className="text-gray-400 text-xs mb-2">Features</p>
                    <p className="text-lg font-semibold text-green-500">SEO Optimized</p>
                  </div>
                  <div className="stat-card p-4">
                    <p className="text-gray-400 text-xs mb-2">Content Type</p>
                    <p className="text-lg font-semibold text-yellow-500">Blog Posts</p>
                  </div>
                </div>
                <div className="mt-4 bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border border-yellow-500/20 rounded-lg p-4">
                  <p className="text-yellow-400 font-semibold mb-2">✨ AI-Powered Blog CMS</p>
                  <ul className="text-gray-300 text-sm space-y-1">
                    <li>🤖 Generate 1500+ word posts with Gemini API</li>
                    <li>📊 Full CRUD operations with markdown editor</li>
                    <li>🎨 Premium gold gradient design system</li>
                    <li>🔍 SEO metadata: descriptions, keywords, tags</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Support Tickets Management Card */}
            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">💬 Support Tickets</h2>
                <Link
                  href="/admin/support"
                  className="mining-btn px-4 py-2 w-full sm:w-auto flex items-center justify-center gap-2"
                  style={{
                    backgroundImage: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                    boxShadow: '0 4px 20px rgba(59, 130, 246, 0.3)'
                  }}
                >
                  <span>🎫</span>
                  <span>Manage Support Tickets</span>
                </Link>
              </div>
              <div className="p-4 md:p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="stat-card p-4">
                    <p className="text-gray-400 text-xs mb-2">Email Threading</p>
                    <p className="text-xl font-bold gradient-text">Enabled</p>
                  </div>
                  <div className="stat-card p-4">
                    <p className="text-gray-400 text-xs mb-2">Average Response</p>
                    <p className="text-lg font-semibold text-green-500">24-48 Hours</p>
                  </div>
                  <div className="stat-card p-4">
                    <p className="text-gray-400 text-xs mb-2">Support Status</p>
                    <p className="text-lg font-semibold text-yellow-500">24/7 Active</p>
                  </div>
                </div>
                <div className="mt-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg p-4">
                  <p className="text-blue-400 font-semibold mb-2">✨ Professional Support System</p>
                  <ul className="text-gray-300 text-sm space-y-1">
                    <li>📧 Email threading with In-Reply-To headers</li>
                    <li>🎫 Full ticket management with status tracking</li>
                    <li>⚡ Priority-based ticket routing</li>
                    <li>💬 Admin reply system with notifications</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">🔧 Maintenance Mode</h2>
                <button
                  onClick={() => setShowMaintenanceModal(true)}
                  className={`mining-btn px-4 py-2 w-full sm:w-auto ${maintenanceMode ? 'bg-green-600 hover:bg-green-700' : 'bg-orange-600 hover:bg-orange-700'}`}
                  disabled={updatingMaintenance}
                >
                  {updatingMaintenance ? '⏳ Updating...' : maintenanceMode ? '✅ Disable Maintenance' : '🚧 Enable Maintenance'}
                </button>
              </div>
              <div className="p-4 md:p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="stat-card p-4">
                    <p className="text-gray-400 text-xs mb-2">Current Status</p>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${maintenanceMode ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`}></div>
                      <p className={`text-xl font-bold ${maintenanceMode ? 'text-red-500' : 'text-green-500'}`}>
                        {maintenanceMode ? 'MAINTENANCE MODE' : 'OPERATIONAL'}
                      </p>
                    </div>
                  </div>
                  <div className="stat-card p-4">
                    <p className="text-gray-400 text-xs mb-2">User Access</p>
                    <p className="text-lg font-semibold text-gray-300">
                      {maintenanceMode ? '🚫 Restricted' : '✅ Full Access'}
                    </p>
                  </div>
                </div>
                {maintenanceMode && (
                  <div className="bg-orange-500 bg-opacity-10 border border-orange-500 rounded-lg p-4">
                    <p className="text-orange-500 font-semibold mb-2">⚠️ Active Maintenance</p>
                    {maintenanceMessage && (
                      <p className="text-gray-300 text-sm mb-2">
                        <span className="text-gray-400">Message:</span> {maintenanceMessage}
                      </p>
                    )}
                    {maintenanceEstimatedEnd && (
                      <p className="text-gray-300 text-sm">
                        <span className="text-gray-400">Estimated End:</span> {maintenanceEstimatedEnd}
                      </p>
                    )}
                  </div>
                )}
                {!maintenanceMode && (
                  <div className="bg-green-500 bg-opacity-10 border border-green-500 rounded-lg p-4">
                    <p className="text-green-500 font-semibold mb-1">✅ Platform Online</p>
                    <p className="text-gray-400 text-sm">All services are operational and accessible to users.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Crash Game Admin Panel */}
            <CrashGameAdminPanel />

            {finishedInvoicesCount > 0 && (
              <div className="mining-card mb-6 border-2 border-orange-500">
                <div className="bg-orange-500 bg-opacity-10 p-4 md:p-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-3xl">⚠️</span>
                        <h3 className="text-lg font-bold text-orange-500">Action Required: Finished Payments</h3>
                      </div>
                      <p className="text-gray-300 text-sm mb-3">
                        <span className="text-orange-500 font-bold text-xl">{finishedInvoicesCount}</span> paid invoice{finishedInvoicesCount > 1 ? 's' : ''} awaiting manual subscription activation
                      </p>
                      <p className="text-gray-400 text-xs">
                        These payments have been confirmed but subscriptions haven't been activated yet. Click below to review and activate.
                      </p>
                    </div>
                    <button
                      onClick={() => router.push('/admin/subscriptions')}
                      className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded font-bold transition-colors whitespace-nowrap shadow-lg pulse-animation"
                    >
                      ⚡ Activate Now
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">💎 Subscriptions</h2>
                <button
                  onClick={() => router.push('/admin/subscriptions')}
                  className="mining-btn px-4 py-2 w-full sm:w-auto"
                >
                  💳 Manage Subscriptions
                </button>
              </div>
              <div className="p-4 md:p-6">
                <p className="text-gray-300 mb-4">
                  Manage premium subscriptions, invoices, and NowPayments integration
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Payment Gateway</p>
                    <p className="text-xl font-bold text-yellow-500">NowPayments</p>
                  </div>
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Supported Coins</p>
                    <p className="text-lg font-bold text-blue-500">BTC, ETH, USDT</p>
                  </div>
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">IGP Boost</p>
                    <p className="text-xl font-bold text-green-500">+5%</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">🎁 Daily Airdrops</h2>
                <button
                  onClick={() => router.push('/admin/airdrops')}
                  className="mining-btn px-4 py-2 w-full sm:w-auto"
                >
                  📋 Manage Airdrops
                </button>
              </div>
              <div className="p-4 md:p-6">
                <p className="text-gray-300 mb-4">
                  View and export pending airdrop claims from premium members
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Pending Claims</p>
                    <p className="text-2xl font-bold text-yellow-500">View Page</p>
                  </div>
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Export Format</p>
                    <p className="text-xl font-bold text-blue-500">CSV</p>
                  </div>
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Distribution</p>
                    <p className="text-xl font-bold text-green-500">Auto PSBT</p>
                  </div>
                </div>
              </div>
            </div>

            {user?.role === 'super_admin' && (
              <div className="mining-card">
                <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <h2 className="text-lg md:text-xl font-bold">🖥️ Managed Nodes</h2>
                  <button
                    onClick={() => router.push('/admin/managed-nodes')}
                    className="mining-btn px-4 py-2 w-full sm:w-auto"
                  >
                    ⚙️ Configure Settings
                  </button>
                </div>
                <div className="p-4 md:p-6">
                  <p className="text-gray-300 mb-4">
                    Configure multi-provider VPS provisioning: Contabo (monthly) & Cloudblast (hourly)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="stat-card p-4 text-center">
                      <p className="text-gray-400 text-xs mb-1">Providers</p>
                      <p className="text-xl font-bold text-yellow-500">2 Active</p>
                    </div>
                    <div className="stat-card p-4 text-center">
                      <p className="text-gray-400 text-xs mb-1">Default Product</p>
                      <p className="text-xl font-bold text-blue-500">V91/V92</p>
                    </div>
                    <div className="stat-card p-4 text-center">
                      <p className="text-gray-400 text-xs mb-1">Auto-Provision</p>
                      <p className="text-xl font-bold text-green-500">Enabled</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">💬 Testimonials</h2>
                <button
                  onClick={() => router.push('/admin/testimonials')}
                  className="mining-btn px-4 py-2 w-full sm:w-auto"
                >
                  ✏️ Manage Testimonials
                </button>
              </div>
              <div className="p-4 md:p-6">
                <p className="text-gray-300 mb-4">
                  Manage social proof testimonials displayed on the landing page
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Location</p>
                    <p className="text-xl font-bold text-yellow-500">Landing Page</p>
                  </div>
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Display Style</p>
                    <p className="text-xl font-bold text-blue-500">Card Grid</p>
                  </div>
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Customizable</p>
                    <p className="text-xl font-bold text-green-500">Yes</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">📊 Analytics</h2>
                <button
                  onClick={() => router.push('/admin/analytics')}
                  className="mining-btn px-4 py-2 w-full sm:w-auto"
                >
                  📈 View Analytics
                </button>
              </div>
              <div className="p-4 md:p-6">
                <p className="text-gray-300 mb-4">
                  Real-time platform insights: online users, sessions, activity, and performance metrics
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Tracking</p>
                    <p className="text-xl font-bold text-green-500">Real-time</p>
                  </div>
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">User Sessions</p>
                    <p className="text-xl font-bold text-blue-500">IP & Activity</p>
                  </div>
                  <div className="stat-card p-4 text-center">
                    <p className="text-gray-400 text-xs mb-1">Charts</p>
                    <p className="text-xl font-bold text-yellow-500">7-Day Timeline</p>
                  </div>
                </div>
              </div>
            </div>

            <UserManagementPanel />

            <div className="mining-card">
              <div className="binance-card-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h2 className="text-lg md:text-xl font-bold">📊 Pending Rewards</h2>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <button
                    onClick={handleGeneratePSBT}
                    disabled={generatingPSBT || pendingRewards.length === 0}
                    className="mining-btn px-4 py-2 w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700"
                  >
                    {generatingPSBT ? '⏳ Generating...' : '💰 Generate Payout Transaction'}
                  </button>
                  <button
                    onClick={handleExportCSV}
                    className="mining-btn px-4 py-2 w-full sm:w-auto"
                  >
                    📤 Export CSV
                  </button>
                  <button
                    onClick={handleResetPoints}
                    className="mining-btn-secondary px-4 py-2 w-full sm:w-auto hover:bg-red-500/20 hover:border-red-500/50"
                  >
                    🔄 Reset IGP
                  </button>
                </div>
              </div>
              <div className="p-4 md:p-6">
                {pendingRewards.length > 0 ? (
                  <div className="mobile-scroll">
                    <table className="mining-table">
                      <thead>
                        <tr>
                          <th>Operator</th>
                          <th>Wallet</th>
                          <th className="text-right">IGP</th>
                          <th className="text-right">Reward</th>
                          <th className="text-right">Nodes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingRewards.map((reward: any, index: number) => (
                          <tr key={index} className="border-b border-gray-800">
                            <td className="py-3">{reward.operator_username}</td>
                            <td className="py-3 font-mono text-sm text-gray-400">
                              {reward.wallet_address}
                            </td>
                            <td className="py-3 text-right text-yellow-500">
                              {reward.node_points.toFixed(2)}
                            </td>
                            <td className="py-3 text-right text-green-500 font-bold">
                              {reward.pending_reward.toFixed(8)}
                            </td>
                            <td className="py-3 text-right">{reward.nodes.length}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-400">No pending rewards yet. Set pool balance first.</p>
                )}
              </div>
            </div>
          </div>
        )}

        <AddNodeModal
          isOpen={showAddNodeModal}
          onClose={() => setShowAddNodeModal(false)}
          onNodeAdded={() => {
            setShowAddNodeModal(false);
            const token = localStorage.getItem('token');
            if (token) {
              loadDashboard(token);
            }
          }}
          currentNodeCount={stats?.nodes?.length || 0}
          maxNodes={subscription?.is_active ? (subscription?.max_nodes || 5) : 1}
          subscription={subscription}
          onUpgradeClick={() => {
            setShowAddNodeModal(false);
            router.push('/subscription');
          }}
          userRole={user?.role}
        />

        {showPointsConfig && (
          <PointsConfigModal
            onClose={() => setShowPointsConfig(false)}
            onSuccess={() => {
              const token = localStorage.getItem('token');
              if (token) {
                loadPointsConfig(token);
              }
            }}
          />
        )}

        {showFlagModal && nodeToFlag && (
          <FlagNodeModal
            isOpen={showFlagModal}
            nodeName={nodeToFlag.name}
            onClose={() => {
              setShowFlagModal(false);
              setNodeToFlag(null);
            }}
            onConfirm={confirmFlagNode}
          />
        )}

        {showEditNodeModal && nodeToEdit && (
          <EditNodeModal
            isOpen={showEditNodeModal}
            node={nodeToEdit}
            onClose={() => {
              setShowEditNodeModal(false);
              setNodeToEdit(null);
            }}
            onNodeUpdated={() => {
              setShowEditNodeModal(false);
              setNodeToEdit(null);
              const token = localStorage.getItem('token');
              if (token) {
                loadDashboard(token);
              }
            }}
          />
        )}

        {show2FAModal && (
          <Airdrop2FAModal
            onVerify={handleVerified2FA}
            onCancel={() => {
              setShow2FAModal(false);
              setClaimingAirdrop(false);
            }}
          />
        )}

        {showPayout2FAModal && (
          <Airdrop2FAModal
            onVerify={handleVerifiedPayout2FA}
            onCancel={() => {
              setShowPayout2FAModal(false);
              setGeneratingPayout(false);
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

        {airdropPsbtData && (
          <PayoutPSBTModal
            isOpen={showAirdropPSBTModal}
            onClose={() => {
              setShowAirdropPSBTModal(false);
              setAirdropPsbtData(null);
            }}
            payouts={airdropPsbtData.payouts}
            transactionHex={airdropPsbtData.transaction_hex}
            transactionInfo={airdropPsbtData.transaction_info}
            walletBalance={airdropPsbtData.wallet_balance}
            onBroadcast={handleBroadcastAirdropTransaction}
            broadcasting={broadcastingAirdropTx}
          />
        )}

        {showMaintenanceModal && (
          <Maintenance2FAModal
            currentMode={maintenanceMode}
            currentMessage={maintenanceMessage}
            currentEstimatedEnd={maintenanceEstimatedEnd}
            onVerify={handleToggleMaintenance}
            onCancel={() => {
              setShowMaintenanceModal(false);
              setUpdatingMaintenance(false);
            }}
          />
        )}

        {referralStats && (
          <CustomizeInviteCodeModal
            isOpen={showCustomizeCodeModal}
            onClose={() => setShowCustomizeCodeModal(false)}
            currentCode={referralStats.invite_code}
            isCustomized={referralStats.invite_code_customized}
            onSuccess={(newCode) => {
              setReferralStats({
                ...referralStats,
                invite_code: newCode,
                invite_code_customized: true,
                referral_link: referralStats.referral_link.replace(referralStats.invite_code, newCode)
              });
            }}
          />
        )}

        <Footer />
        
        {/* Mobile spacer - creates scrollable space above mobile nav */}
        <div className="md:hidden" style={{ height: '130px', minHeight: '130px', visibility: 'hidden' }} aria-hidden="true">
          ⚡ Powered by Interchained
        </div>

        <MobileBottomNav />
      </div>
    </div>
  );
}
