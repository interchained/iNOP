'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useEffect } from 'react';
import axios from 'axios';
import Toast from '../../../components/Toast';

interface AddNodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNodeAdded: () => void;
  currentNodeCount?: number;
  maxNodes?: number;
  subscription?: any;
  onUpgradeClick?: () => void;
  userRole?: string;
}

interface UserOption {
  username: string;
  email: string;
  tier: string;
}

export default function AddNodeModal({ isOpen, onClose, onNodeAdded, currentNodeCount = 0, maxNodes = 1, subscription, onUpgradeClick, userRole }: AddNodeModalProps) {
  const [formData, setFormData] = useState({
    node_name: '',
    p2p_host: '',
    p2p_port: '',
    wallet_address: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [walletError, setWalletError] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' } | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  
  // Managed service states
  const [selectedUsername, setSelectedUsername] = useState<string>('');
  const [userList, setUserList] = useState<UserOption[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [selectedUserNodeCount, setSelectedUserNodeCount] = useState<number>(0);
  const [selectedUserMaxNodes, setSelectedUserMaxNodes] = useState<number>(1);
  const [showLimitWarning, setShowLimitWarning] = useState(false);

  
  const isAdmin = userRole === 'moderator' || userRole === 'super_admin';
  const isSuperAdmin = userRole === 'super_admin';

  // Check if user needs 2FA (operators/moderators with 2FA enabled)
  useEffect(() => {
    if (isOpen && !isSuperAdmin) {
      checkUserNeeds2FA();
    }
  }, [isOpen, isSuperAdmin]);

  // Fetch user list for admins
  useEffect(() => {
    if (isOpen && isAdmin) {
      fetchUsernames();
    }
  }, [isOpen, isAdmin]);

  const checkUserNeeds2FA = async () => {
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.get(`${getApiUrl()}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const user = response.data;
      // Only require 2FA for operators/moderators (not super_admins)
      if (user.two_factor_enabled && (userRole === 'operator' || userRole === 'moderator')) {
        setRequires2FA(true);
      }
    } catch (err) {
      console.error('Failed to check 2FA status:', err);
    }
  };

  const fetchUsernames = async () => {
    setLoadingUsers(true);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.get(`${getApiUrl()}/api/nodes/usernames`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUserList(response.data);
    } catch (err) {
      console.error('Failed to fetch usernames:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  // Reset modal state when closed
  useEffect(() => {
    if (!isOpen) {
      setTwoFactorCode('');
      setRequires2FA(false);
      setError('');
      setWalletError('');
    }
  }, [isOpen]);

  // Fetch selected user's node count and subscription limits
  const fetchUserNodeInfo = async (username: string) => {
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.get(`${getApiUrl()}/api/admin/users/${username}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const userData = response.data;
      setSelectedUserNodeCount(userData.node_count || 0);
      
      // Determine max nodes from subscription
      if (userData.subscription?.is_active) {
        setSelectedUserMaxNodes(userData.subscription.max_nodes || 1);
      } else {
        setSelectedUserMaxNodes(1); // Free tier
      }
    } catch (err) {
      console.error('Failed to fetch user node info:', err);
      setSelectedUserNodeCount(0);
      setSelectedUserMaxNodes(1);
    }
  };

  // Fetch node info when selected user changes
  useEffect(() => {
    if (selectedUsername) {
      fetchUserNodeInfo(selectedUsername);
    } else {
      setSelectedUserNodeCount(0);
      setSelectedUserMaxNodes(1);
    }
  }, [selectedUsername]);

  if (!isOpen) return null;

  const validateBech32 = (address: string): boolean => {
    // Interchained uses bech32 format with "itc" prefix (itc1...)
    if (!address.startsWith('itc1')) {
      setWalletError('Address must start with "itc1"');
      return false;
    }
    
    // Bech32 character set (no 'b', 'i', 'o', '1' except prefix)
    const bech32Charset = /^itc1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]+$/;
    if (!bech32Charset.test(address)) {
      setWalletError('Invalid bech32 format');
      return false;
    }
    
    // Length check (typical bech32 addresses are 42-62 characters)
    if (address.length < 42 || address.length > 90) {
      setWalletError('Invalid address length');
      return false;
    }
    
    setWalletError('');
    return true;
  };

  const handleWalletChange = (value: string) => {
    setFormData({ ...formData, wallet_address: value });
    if (value.length > 3) {
      validateBech32(value);
    } else {
      setWalletError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check node limit before submission (skip for super_admin)
    if (!selectedUsername && userRole !== 'super_admin' && currentNodeCount >= maxNodes) {
      setError(subscription?.is_active 
        ? `You've reached your tier limit of ${maxNodes} nodes. Please remove a node or upgrade your subscription.`
        : 'Free users can only register 1 node. Please upgrade to Premium to register more nodes.');
      return;
    }
    
    // For managed service: check if user will exceed their limit
    if (selectedUsername && selectedUserNodeCount >= selectedUserMaxNodes) {
      setShowLimitWarning(true);
      return;
    }
    
    await submitNode();
  };

  const submitNode = async () => {
    setLoading(true);
    setError('');

    // Validate wallet before submission
    if (!validateBech32(formData.wallet_address)) {
      setLoading(false);
      setError('Please enter a valid Interchained wallet address');
      return;
    }

    const token = localStorage.getItem('token');

    try {
      // Build request URL with optional for_username parameter
      const params = selectedUsername ? `?for_username=${encodeURIComponent(selectedUsername)}` : '';
      
      // Include 2FA code if required
      const requestBody: any = {
        node_name: formData.node_name,
        p2p_host: formData.p2p_host,
        p2p_port: parseInt(formData.p2p_port),
        wallet_address: formData.wallet_address
      };
      
      if (requires2FA && twoFactorCode) {
        requestBody.two_factor_code = twoFactorCode;
      }
      
      await axios.post(`${getApiUrl()}/api/nodes${params}`, requestBody, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setFormData({
        node_name: '',
        p2p_host: '',
        p2p_port: '',
        wallet_address: ''
      });
      setTwoFactorCode('');
      
      // Show success toast
      const nodeOwner = selectedUsername ? `for ${selectedUsername}` : '';
      setToast({
        message: `✓ Node "${formData.node_name}" registered successfully ${nodeOwner}!`,
        type: 'success'
      });
      
      onNodeAdded();
      onClose();
    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || 'Failed to register node';
      setError(errorMessage);
      
      // Also show toast for better visibility on mobile
      setToast({
        message: errorMessage,
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div 
        className="modal-content max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">🚀 Register New Node</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>

        {/* 2FA Required Warning (for operators/moderators without 2FA) */}
        {!isSuperAdmin && !requires2FA && (
          <div className="mb-6 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="text-2xl">⚠️</div>
              <div className="flex-1">
                <h3 className="text-yellow-500 font-bold mb-1">2FA Required</h3>
                <p className="text-gray-300 text-sm mb-3">
                  You must enable 2FA before adding nodes (wallet-related operation). This is a security requirement to protect your account.
                </p>
                <button
                  onClick={() => {
                    onClose();
                    window.location.href = '/settings';
                  }}
                  className="px-4 py-2 bg-yellow-500 text-black font-bold rounded hover:bg-yellow-400 transition-colors text-sm"
                >
                  Go to Settings to Enable 2FA
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Node Limit Info */}
        <div className={`p-4 rounded-lg mb-4 ${
          isAdmin
            ? 'bg-gradient-to-r from-yellow-500/20 via-green-500/20 to-yellow-500/20 border border-yellow-500' 
            : currentNodeCount >= maxNodes 
              ? 'bg-red-500 bg-opacity-20 border border-red-500' 
              : 'bg-blue-500 bg-opacity-20 border border-blue-500'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-semibold ${
                isAdmin 
                  ? 'text-yellow-400' 
                  : currentNodeCount >= maxNodes ? 'text-red-400' : 'text-blue-400'
              }`}>
                {isAdmin 
                  ? '👑 Guardian of the Interchained, Welcome' 
                  : currentNodeCount >= maxNodes 
                    ? '⚠️ Node Limit Reached' 
                    : '📊 Node Registration Limit'}
              </p>
              <p className="text-xs text-gray-300 mt-1">
                {isAdmin ? (
                  <>You have <span className="text-green-400 font-bold">unlimited node capacity</span> as a network guardian</>
                ) : subscription && subscription.is_active ? (
                  <>You're registered as <span className="text-yellow-500 font-bold">{subscription.tier_name}</span> - You can register up to <span className="font-bold text-purple-500">{maxNodes} nodes</span></>
                ) : (
                  <>Free users can register <span className="font-bold">1 node</span>. <span 
                    onClick={onUpgradeClick} 
                    className="text-yellow-500 underline cursor-pointer hover:text-yellow-400 transition-colors"
                  >Upgrade to Premium</span> to register more nodes.</>
                )}
              </p>
            </div>
            <div className="text-right">
              <p className={`text-2xl font-bold ${
                isAdmin 
                  ? 'text-yellow-400' 
                  : currentNodeCount >= maxNodes ? 'text-red-400' : 'text-green-400'
              }`}>
                {isAdmin ? '∞' : `${currentNodeCount}/${maxNodes}`}
              </p>
              <p className="text-xs text-gray-400">Nodes</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Managed Service: User Selection (Admin Only) */}
          {isAdmin && (
            <div className="bg-gradient-to-r from-purple-900/30 via-blue-900/30 to-purple-900/30 border border-purple-500/50 rounded-lg p-4 mb-4">
              <label className="block text-sm font-medium mb-2 text-purple-300">
                Add Node For (Managed Service)
              </label>
              <select
                value={selectedUsername}
                onChange={(e) => setSelectedUsername(e.target.value)}
                className="binance-input w-full"
                disabled={loadingUsers}
              >
                <option value="">Myself (your account)</option>
                {userList.map((user) => (
                  <option key={user.username} value={user.username}>
                    {user.username} ({user.email}) - {user.tier}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-400 mt-2">
                As an admin, you can add nodes on behalf of other users for managed services
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Node Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.node_name}
              onChange={(e) => setFormData({ ...formData, node_name: e.target.value })}
              className="binance-input w-full"
              placeholder="My Interchained Node"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              P2P Endpoint <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input
                type="text"
                value={formData.p2p_host}
                onChange={(e) => setFormData({ ...formData, p2p_host: e.target.value })}
                className="binance-input w-full"
                placeholder="node.example.com or IP"
                required
              />
              <input
                type="number"
                value={formData.p2p_port}
                onChange={(e) => setFormData({ ...formData, p2p_port: e.target.value })}
                className="binance-input w-24"
                placeholder="8333"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Wallet Address (for payouts) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.wallet_address}
              onChange={(e) => handleWalletChange(e.target.value)}
              className={`binance-input w-full font-mono ${walletError ? 'border-red-500' : ''}`}
              placeholder="itc1q..."
              required
            />
            {walletError ? (
              <p className="text-xs text-red-400 mt-1">
                ⚠️ {walletError}
              </p>
            ) : (
              <p className="text-xs text-gray-500 mt-1">
                Enter your Interchained bech32 address (starts with itc1)
              </p>
            )}
          </div>

          {/* 2FA Code Input (only for operators/moderators with 2FA enabled) */}
          {requires2FA && (
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                2FA Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                className="binance-input w-full font-mono text-center text-2xl tracking-widest"
                placeholder="000000"
                maxLength={6}
                pattern="[0-9]*"
                inputMode="numeric"
                required
                autoComplete="one-time-code"
              />
              <p className="text-xs text-yellow-500 mt-1 flex items-center gap-1">
                🔒 2FA required for wallet-related operations
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-900 bg-opacity-30 border border-red-500 text-red-400 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || (!isAdmin && !selectedUsername && currentNodeCount >= maxNodes)}
              className="flex-1 binance-btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              title={(!isAdmin && !selectedUsername && currentNodeCount >= maxNodes) ? 'Node limit reached' : ''}
            >
              {loading ? 'Registering...' : (!isAdmin && !selectedUsername && currentNodeCount >= maxNodes) ? '🔒 Limit Reached' : selectedUsername ? `Add Node for ${selectedUsername}` : 'Register Node'}
            </button>
          </div>
        </form>
      </div>

      {/* Managed Service Limit Warning Modal */}
      {showLimitWarning && (
        <div className="modal-backdrop" style={{ zIndex: 1001 }} onClick={() => setShowLimitWarning(false)}>
          <div 
            className="modal-content max-w-md w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="text-center mb-6">
                <div className="text-6xl mb-4">⚠️</div>
                <h3 className="text-xl font-bold text-yellow-500 mb-2">Subscription Limit Reached</h3>
                <p className="text-gray-300">
                  User <span className="text-yellow-500 font-bold">{selectedUsername}</span> has reached their node limit
                </p>
                <div className="mt-4 p-4 bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-400">Current Nodes: <span className="text-red-400 font-bold">{selectedUserNodeCount}</span></p>
                  <p className="text-sm text-gray-400">Max Allowed: <span className="text-yellow-500 font-bold">{selectedUserMaxNodes}</span></p>
                </div>
                <p className="text-sm text-gray-400 mt-4">
                  This user needs to upgrade their subscription or remove a node before adding more nodes.
                </p>
              </div>
              
              <div className="flex gap-4">
                <button
                  onClick={() => setShowLimitWarning(false)}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-yellow-600 to-yellow-500 hover:from-yellow-500 hover:to-yellow-400 rounded font-bold"
                >
                  OK, Got It
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
