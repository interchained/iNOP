'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useEffect } from 'react';
import axios from 'axios';

interface EditNodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNodeUpdated: () => void;
  node: any;
}

export default function EditNodeModal({ isOpen, onClose, onNodeUpdated, node }: EditNodeModalProps) {
  const [formData, setFormData] = useState({
    node_name: '',
    p2p_host: '',
    p2p_port: '',
    wallet_address: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [walletError, setWalletError] = useState('');

  

  useEffect(() => {
    if (node && isOpen) {
      setFormData({
        node_name: node.node_name || '',
        p2p_host: node.p2p_host || '',
        p2p_port: node.p2p_port?.toString() || '',
        wallet_address: node.wallet_address || ''
      });
    }
  }, [node, isOpen]);

  if (!isOpen) return null;

  const validateBech32 = (address: string): boolean => {
    if (!address.startsWith('itc1')) {
      setWalletError('Address must start with "itc1"');
      return false;
    }
    
    const bech32Charset = /^itc1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]+$/;
    if (!bech32Charset.test(address)) {
      setWalletError('Invalid bech32 format');
      return false;
    }
    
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
    setLoading(true);
    setError('');

    if (!validateBech32(formData.wallet_address)) {
      setLoading(false);
      setError('Please enter a valid Interchained wallet address');
      return;
    }

    const token = localStorage.getItem('token');

    try {
      await axios.put(`${getApiUrl()}/api/nodes/${node.id}`, {
        node_name: formData.node_name,
        p2p_host: formData.p2p_host,
        p2p_port: parseInt(formData.p2p_port),
        wallet_address: formData.wallet_address
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      onNodeUpdated();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update node');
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
          <h2 className="text-2xl font-bold">✏️ Edit Node Configuration</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>

        <div className="bg-blue-500 bg-opacity-10 border border-blue-500 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-400">
            💡 <span className="font-semibold">Pro Tip:</span> You can update your node's configuration if ports change or you need to fix connection details.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                P2P Host <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.p2p_host}
                onChange={(e) => setFormData({ ...formData, p2p_host: e.target.value })}
                className="binance-input w-full"
                placeholder="node.example.com or IP"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                P2P Port <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.p2p_port}
                onChange={(e) => setFormData({ ...formData, p2p_port: e.target.value })}
                className="binance-input w-full"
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
              disabled={loading}
              className="flex-1 binance-btn-primary py-3 disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Update Node'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
