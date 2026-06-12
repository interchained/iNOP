'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { apiUrl } from '@/lib/api';

interface CrashSettings {
  min_bet: number;
  max_bet: number;
  house_edge: number;
  min_players: number;
  round_duration: number;
  is_paused: boolean;
}

interface BankrollInfo {
  total_bankroll: number;
  reserved_for_bets: number;
  available: number;
}

export default function CrashGameAdminPanel() {
  const [settings, setSettings] = useState<CrashSettings | null>(null);
  const [bankroll, setBankroll] = useState<BankrollInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [minBet, setMinBet] = useState('');
  const [maxBet, setMaxBet] = useState('');
  const [houseEdge, setHouseEdge] = useState('');
  const [minPlayers, setMinPlayers] = useState('');
  const [roundDuration, setRoundDuration] = useState('');

  useEffect(() => {
    loadSettings();
    // Refresh every 10 seconds
    const interval = setInterval(loadSettings, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(apiUrl('/api/crash/settings'), {
        headers: { Authorization: `Bearer ${token}` }
      });

      const s = response.data.settings;
      const b = response.data.bankroll;

      setSettings(s);
      setBankroll(b);

      // Initialize form values
      setMinBet(s.min_bet?.toString() || '');
      setMaxBet(s.max_bet?.toString() || '');
      setHouseEdge((s.house_edge * 100)?.toString() || '');
      setMinPlayers(s.min_players?.toString() || '');
      setRoundDuration(s.round_duration?.toString() || '');

      setLoading(false);
    } catch (error: any) {
      console.error('Failed to load crash settings:', error);
      setMessage({ type: 'error', text: error.response?.data?.detail || 'Failed to load settings' });
      setLoading(false);
    }
  };

  const updateSettings = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('token');
      const updates: any = {};

      if (minBet) updates.min_bet = parseInt(minBet);
      if (maxBet) updates.max_bet = parseInt(maxBet);
      if (houseEdge) updates.house_edge = parseFloat(houseEdge) / 100;
      if (minPlayers) updates.min_players = parseInt(minPlayers);
      if (roundDuration) updates.round_duration = parseInt(roundDuration);

      await axios.post(apiUrl('/api/crash/settings'), updates, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage({ type: 'success', text: '✓ Settings updated successfully' });
      await loadSettings();
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.detail || 'Failed to update settings' });
    } finally {
      setSaving(false);
    }
  };

  const togglePause = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('token');
      const endpoint = settings?.is_paused ? '/api/crash/resume' : '/api/crash/pause';

      await axios.post(apiUrl(endpoint), {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage({ 
        type: 'success', 
        text: settings?.is_paused ? '✓ Game resumed' : '✓ Game paused' 
      });
      await loadSettings();
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.detail || 'Failed to toggle pause' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="binance-card p-6">
        <div className="flex items-center justify-center h-48">
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="mining-card">
      <div className="binance-card-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2">
          🎮 Crash Game Administration
        </h2>
        <button
          onClick={togglePause}
          disabled={saving}
          className={`px-6 py-3 rounded-xl font-semibold transition-all hover:scale-105 disabled:opacity-50 shadow-lg ${
            settings?.is_paused
              ? 'text-white'
              : 'text-white'
          }`}
          style={
            settings?.is_paused
              ? {
                  backgroundImage: 'linear-gradient(135deg, #10b981, #059669)',
                  boxShadow: '0 4px 20px rgba(16, 185, 129, 0.3)'
                }
              : {
                  backgroundImage: 'linear-gradient(135deg, #ef4444, #dc2626)',
                  boxShadow: '0 4px 20px rgba(239, 68, 68, 0.3)'
                }
          }
        >
          {settings?.is_paused ? '▶ Resume Game' : '⏸ Pause Game'}
        </button>
      </div>
      
      <div className="p-6">
        {message && (
          <div
            className={`p-4 rounded-xl mb-6 backdrop-blur-sm ${
              message.type === 'success'
                ? 'bg-green-500/10 border border-green-500/30 text-green-400'
                : 'bg-red-500/10 border border-red-500/30 text-red-400'
            }`}
          >
            <p className="font-semibold">{message.text}</p>
          </div>
        )}

        {/* Bankroll Info */}
        {bankroll && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div 
              className="relative overflow-hidden rounded-xl p-5 backdrop-blur-md border"
              style={{
                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.1))',
                borderColor: 'rgba(245, 158, 11, 0.3)',
                boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)'
              }}
            >
              <div className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">Total Bankroll</div>
              <div 
                className="text-3xl font-bold mb-1"
                style={{
                  backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent'
                }}
              >
                {(bankroll.total_bankroll || 0).toLocaleString()}
              </div>
              <div className="text-sm text-gray-500">IGP Points</div>
            </div>
            
            <div 
              className="relative overflow-hidden rounded-xl p-5 backdrop-blur-md border"
              style={{
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(147, 51, 234, 0.1))',
                borderColor: 'rgba(59, 130, 246, 0.3)',
                boxShadow: '0 4px 16px rgba(59, 130, 246, 0.1)'
              }}
            >
              <div className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">Reserved (Active Bets)</div>
              <div className="text-3xl font-bold text-blue-400 mb-1">
                {(bankroll.reserved_for_bets || 0).toLocaleString()}
              </div>
              <div className="text-sm text-gray-500">IGP Points</div>
            </div>
            
            <div 
              className="relative overflow-hidden rounded-xl p-5 backdrop-blur-md border"
              style={{
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1))',
                borderColor: 'rgba(16, 185, 129, 0.3)',
                boxShadow: '0 4px 16px rgba(16, 185, 129, 0.1)'
              }}
            >
              <div className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">Available</div>
              <div className="text-3xl font-bold text-green-400 mb-1">
                {(bankroll.available || 0).toLocaleString()}
              </div>
              <div className="text-sm text-gray-500">IGP Points</div>
            </div>
          </div>
        )}

      {/* Game Status */}
      {settings?.is_paused && (
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg mb-6">
          <div className="flex items-center gap-2 text-red-400">
            <span className="text-2xl">⏸</span>
            <div>
              <div className="font-bold">Game is Paused</div>
              <div className="text-sm text-gray-400">No new rounds will start until resumed</div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Form */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Min Bet */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Minimum Bet (IGP)
            </label>
            <input
              type="number"
              value={minBet}
              onChange={(e) => setMinBet(e.target.value)}
              className="binance-input"
              placeholder="1000"
              min="1"
            />
            <div className="text-xs text-gray-500 mt-1">
              Current: {settings?.min_bet?.toLocaleString() || 'N/A'} IGP
            </div>
          </div>

          {/* Max Bet */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Maximum Bet (IGP)
            </label>
            <input
              type="number"
              value={maxBet}
              onChange={(e) => setMaxBet(e.target.value)}
              className="binance-input"
              placeholder="100000"
              min="1"
              max="100000"
            />
            <div className="text-xs text-gray-500 mt-1">
              Current: {settings?.max_bet?.toLocaleString() || 'N/A'} IGP
            </div>
          </div>

          {/* House Edge */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              House Edge (%)
            </label>
            <input
              type="number"
              step="0.1"
              value={houseEdge}
              onChange={(e) => setHouseEdge(e.target.value)}
              className="binance-input"
              placeholder="2.0"
              min="0"
              max="10"
            />
            <div className="text-xs text-gray-500 mt-1">
              Current: {((settings?.house_edge || 0) * 100).toFixed(1)}%
            </div>
          </div>

          {/* Min Players */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Minimum Players
            </label>
            <input
              type="number"
              value={minPlayers}
              onChange={(e) => setMinPlayers(e.target.value)}
              className="binance-input"
              placeholder="1"
              min="1"
            />
            <div className="text-xs text-gray-500 mt-1">
              Current: {settings?.min_players || 'N/A'}
            </div>
          </div>

          {/* Round Duration */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Round Duration (seconds)
            </label>
            <input
              type="number"
              value={roundDuration}
              onChange={(e) => setRoundDuration(e.target.value)}
              className="binance-input"
              placeholder="60"
              min="10"
              max="300"
            />
            <div className="text-xs text-gray-500 mt-1">
              Current: {settings?.round_duration || 'N/A'}s
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-6">
          <button
            onClick={updateSettings}
            disabled={saving}
            className="px-10 py-4 rounded-xl font-bold text-lg text-white transition-all hover:scale-105 disabled:opacity-50 shadow-lg"
            style={{
              backgroundImage: 'linear-gradient(135deg, #f59e0b, #d97706)',
              boxShadow: '0 6px 24px rgba(245, 158, 11, 0.3)'
            }}
          >
            {saving ? '⏳ Saving...' : '💾 Save Settings'}
          </button>
        </div>
      </div>

        {/* Info Box */}
        <div 
          className="mt-8 p-5 rounded-xl backdrop-blur-sm border"
          style={{
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(147, 51, 234, 0.1))',
            borderColor: 'rgba(59, 130, 246, 0.3)'
          }}
        >
          <div className="text-sm text-gray-300">
            <div className="font-bold text-blue-400 mb-3 flex items-center gap-2">
              <span className="text-xl">ℹ️</span>
              <span>Settings Information</span>
            </div>
            <ul className="space-y-1 text-xs">
              <li>• Min bet must be at least 100 IGP (1 IGP for testing only)</li>
              <li>• Max bet cannot exceed 100,000 IGP</li>
              <li>• House edge range: 0-10%</li>
              <li>• Changes apply to new rounds immediately</li>
              <li>• Pausing stops new rounds but doesn't affect active ones</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
