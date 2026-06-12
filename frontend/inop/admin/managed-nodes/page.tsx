'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { apiUrl } from '@/lib/api';

interface ManagedNode {
  id: string;
  username: string;
  instance_id: string;
  ip_address: string | null;
  status: string;
  node_id: string | null;
  p2p_endpoint: string;
  subscription_tier: string;
  subscription_end: string | null;
  created_at: string;
  expires_at: string;
  provider?: string;
  blocks?: number | null;
  peers?: number | null;
  last_heartbeat?: string | null;
}

export default function ManagedNodesAdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [nodes, setNodes] = useState<ManagedNode[]>([]);
  const [loadingNodes, setLoadingNodes] = useState(true);
  
  const [provisioning, setProvisioning] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [registering, setRegistering] = useState<string | null>(null);
  const [rebooting, setRebooting] = useState<string | null>(null);
  const [subscribersNeedingVPS, setSubscribersNeedingVPS] = useState<any[]>([]);
  const [recovering, setRecovering] = useState(false);
  
  // Provider settings state
  const [providers, setProviders] = useState<any[]>([]);
  const [defaultProvider, setDefaultProvider] = useState('contabo');
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [savingProvider, setSavingProvider] = useState(false);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [providerMessage, setProviderMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  
  // Provider-specific settings
  const [digitaloceanProduct, setDigitaloceanProduct] = useState('s-1vcpu-2gb');
  const [savingProviderSettings, setSavingProviderSettings] = useState(false);
  const [providerSettingsMessage, setProviderSettingsMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Filtering and search
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Provider badge configuration
  const providerBadgeConfig = {
    contabo: { emoji: '🇩🇪', name: 'Contabo', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
    cloudblast: { emoji: '🇳🇱', name: 'Cloudblast', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
    digitalocean: { emoji: '🌊', name: 'DigitalOcean', color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' }
    // ovhcloud: { emoji: '🌍', name: 'OVHcloud', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' } // Disabled: API doesn't support auto-provisioning
  };

  const getProviderBadge = (provider?: string) => {
    const providerKey = provider || 'contabo';
    const config = providerBadgeConfig[providerKey as keyof typeof providerBadgeConfig] || providerBadgeConfig.contabo;
    return config;
  };

  const getProviderDisplayName = (provider: string) => {
    const names: Record<string, string> = {
      'contabo': 'Contabo',
      'cloudblast': 'Cloudblast',
      'digitalocean': 'DigitalOcean',
      'ovhcloud': 'OVHcloud'
    };
    return names[provider] || 'Contabo';
  };

  useEffect(() => {
    checkAuth();
  }, [router]);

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

      // Token valid, load all data
      loadNodes(token);
      loadSubscribersNeedingVPS(token);
      loadProviders(token);
      loadProviderSettings(token);
      setLoading(false);

      
      // Refresh data every 15 seconds
      const interval = setInterval(() => {
        loadNodes(token);
        loadSubscribersNeedingVPS(token);
      }, 15000);
      
      return () => clearInterval(interval);
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/auth/login');
    }
  };


  const loadNodes = async (token: string) => {
    try {
      const response = await axios.get(
        apiUrl('/api/managed-nodes/admin/all'),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNodes(response.data);
    } catch (error: any) {
      console.error('Failed to load nodes:', error);
    } finally {
      setLoadingNodes(false);
    }
  };

  const loadSubscribersNeedingVPS = async (token: string) => {
    try {
      // Get all active subscriptions
      const subsResponse = await axios.get(
        apiUrl('/api/subscriptions/admin/all-subscriptions'),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const allSubs = subsResponse.data.subscriptions || [];
      
      // Get all managed nodes
      const nodesResponse = await axios.get(
        apiUrl('/api/managed-nodes/admin/all'),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const existingNodes = nodesResponse.data || [];
      const usersWithNodes = new Set(existingNodes.map((n: any) => n.username));
      
      // Filter subscribers who:
      // 1. Have active subscription
      // 2. Have wallet address
      // 3. Tier includes managed nodes (managed_nodes_limit > 0)
      // 4. Don't have a managed node yet
      const needsVPS = allSubs.filter((sub: any) => 
        sub.is_active && 
        sub.wallet_address && 
        sub.managed_nodes_limit > 0 &&
        !usersWithNodes.has(sub.username)
      );
      
      setSubscribersNeedingVPS(needsVPS);
    } catch (error: any) {
      console.error('Failed to load subscribers needing VPS:', error);
    }
  };

  const loadProviders = async (token: string) => {
    try {
      const [providersResponse, defaultResponse] = await Promise.all([
        axios.get(
          apiUrl('/api/admin/providers'),
          { headers: { Authorization: `Bearer ${token}` } }
        ),
        axios.get(
          apiUrl('/api/admin/providers/default'),
          { headers: { Authorization: `Bearer ${token}` } }
        )
      ]);
      
      setProviders(providersResponse.data.providers);
      setDefaultProvider(defaultResponse.data.default_provider);
    } catch (error: any) {
      console.error('Failed to load providers:', error);
    } finally {
      setLoadingProviders(false);
    }
  };

  const loadProviderSettings = async (token: string) => {
    try {
      const response = await axios.get(
        apiUrl('/api/managed-nodes/admin/settings'),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.digitalocean_product_id) {
        setDigitaloceanProduct(response.data.digitalocean_product_id);
      }
    } catch (error: any) {
      console.error('Failed to load provider settings:', error);
    }
  };

  const handleSaveProviderSettings = async () => {
    setSavingProviderSettings(true);
    setProviderSettingsMessage(null);
    const token = localStorage.getItem('token');
    
    try {
      await axios.put(
        apiUrl('/api/managed-nodes/admin/settings'),
        { 
          custom_image_id: '',
          default_product_id: 'V91',
          default_region: 'EU',
          digitalocean_product_id: digitaloceanProduct 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setProviderSettingsMessage({ 
        type: 'success', 
        text: '✅ DigitalOcean settings saved successfully!' 
      });
    } catch (error: any) {
      setProviderSettingsMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'Failed to save settings' 
      });
    } finally {
      setSavingProviderSettings(false);
    }
  };

  const handleSaveDefaultProvider = async () => {
    setSavingProvider(true);
    setProviderMessage(null);
    const token = localStorage.getItem('token');
    
    try {
      await axios.put(
        apiUrl('/api/admin/providers/default'),
        { provider: defaultProvider },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setProviderMessage({ 
        type: 'success', 
        text: `✅ Default provider set to ${defaultProvider.toUpperCase()}!` 
      });
    } catch (error: any) {
      setProviderMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'Failed to save default provider' 
      });
    } finally {
      setSavingProvider(false);
    }
  };

  const handleTestProvider = async (providerName: string) => {
    setTestingProvider(providerName);
    setProviderMessage(null);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(
        apiUrl(`/api/admin/providers/${providerName.toLowerCase()}/test`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setProviderMessage({ 
        type: 'success', 
        text: `✅ ${providerName.toUpperCase()}: ${response.data.message}` 
      });
    } catch (error: any) {
      const errorDetail = error.response?.data?.detail;
      const errorMessage = typeof errorDetail === 'string' 
        ? errorDetail 
        : (typeof errorDetail === 'object' 
            ? JSON.stringify(errorDetail) 
            : 'Test failed');
      
      setProviderMessage({ 
        type: 'error', 
        text: `❌ ${providerName.toUpperCase()}: ${errorMessage}` 
      });
    } finally {
      setTestingProvider(null);
    }
  };

  const handleRecoverOrphaned = async () => {
    const providerName = getProviderDisplayName(defaultProvider);
    if (!confirm(`🔄 Sync with ${providerName}?\n\nThis will:\n✅ Add missing VPS instances to database\n🗑️ Remove database records for deleted instances\n\nContinue?`)) {
      return;
    }
    
    setRecovering(true);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(
        apiUrl('/api/managed-nodes/admin/recover-orphaned'),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const { recovered, cleaned_up, orphaned, total_recovered, total_cleaned_up, total_orphaned, message } = response.data;
      
      let resultParts: string[] = [];
      
      if (total_recovered > 0) {
        const recoveredList = recovered.map((r: any) => 
          `  • ${r.username} (${r.tier}) - Instance ${r.instance_id}`
        ).join('\n');
        resultParts.push(`✅ Recovered ${total_recovered} instance(s):\n${recoveredList}`);
      }
      
      if (total_cleaned_up > 0) {
        const cleanedList = cleaned_up.map((c: any) => 
          `  • ${c.username} (${c.tier}) - Instance ${c.instance_id}`
        ).join('\n');
        resultParts.push(`🗑️ Cleaned up ${total_cleaned_up} deleted instance(s):\n${cleanedList}`);
      }
      
      if (total_orphaned > 0) {
        const orphanedList = orphaned.map((o: any) => 
          `  • Instance ${o.instance_id} - ${o.reason}`
        ).join('\n');
        resultParts.push(`⚠️ Found ${total_orphaned} orphaned instance(s):\n${orphanedList}`);
      }
      
      const providerName = getProviderDisplayName(defaultProvider);
      const resultMessage = resultParts.length > 0 
        ? `🔄 ${message}\n\n${resultParts.join('\n\n')}`
        : `✅ Perfect sync! Database matches ${providerName} exactly.`;
      
      setProviderMessage({ 
        type: 'success', 
        text: resultMessage
      });
      
      // Refresh data
      loadNodes(token!);
      loadSubscribersNeedingVPS(token!);
    } catch (error: any) {
      const providerName = getProviderDisplayName(defaultProvider);
      setProviderMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || `Failed to sync with ${providerName}` 
      });
    } finally {
      setRecovering(false);
    }
  };

  const handleProvisionVPS = async (username: string) => {
    const providerName = getProviderDisplayName(defaultProvider);
    if (!confirm(`Provision a managed VPS for ${username}?\n\nThis will create a new ${providerName} instance and start the ITC node setup.`)) {
      return;
    }
    
    setProvisioning(username);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(
        apiUrl(`/api/managed-nodes/admin/provision-for-user?username=${username}`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setProviderMessage({ 
        type: 'success', 
        text: `✅ VPS provisioning started for ${username}! Instance ID: ${response.data.instance_id}` 
      });
      
      // Refresh data
      loadNodes(token!);
      loadSubscribersNeedingVPS(token!);
    } catch (error: any) {
      setProviderMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || `Failed to provision VPS for ${username}` 
      });
    } finally {
      setProvisioning(null);
    }
  };

  const handleManualRegister = async (nodeId: string, username: string) => {
    setRegistering(nodeId);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(
        apiUrl(`/api/managed-nodes/admin/manual-register/${nodeId}`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setProviderMessage({ 
          type: 'success', 
          text: `✅ Manually registered ${username} as P2P node! Node ID: ${response.data.node_id}` 
        });
      } else {
        setProviderMessage({ 
          type: 'error', 
          text: response.data.error || 'Failed to register node' 
        });
      }
      
      // Refresh data
      loadNodes(token!);
    } catch (error: any) {
      setProviderMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || `Failed to manually register ${username}` 
      });
    } finally {
      setRegistering(null);
    }
  };

  const handleRefreshNode = async (nodeId: string, username: string) => {
    setRefreshing(nodeId);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(
        apiUrl(`/api/managed-nodes/admin/refresh-from-contabo/${nodeId}`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setProviderMessage({ 
        type: 'success', 
        text: `✅ Refreshed ${username}: ${response.data.ip_address || 'No IP'} - ${response.data.contabo_status}` 
      });
      
      // Refresh data immediately
      loadNodes(token!);
    } catch (error: any) {
      setProviderMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || `Failed to refresh node status` 
      });
    } finally {
      setRefreshing(null);
    }
  };

  const handleRebootNode = async (nodeId: string, username: string, provider: string) => {
    const providerName = getProviderDisplayName(provider);
    if (!confirm(`🔄 REBOOT MANAGED NODE (ICOE)?\n\nUser: ${username}\nProvider: ${providerName}\n\nThis will:\n• Restart the ${providerName} VPS instance\n• Node will be offline for ~2-5 minutes\n• Blockchain sync will resume automatically\n\nContinue?`)) {
      return;
    }
    
    setRebooting(nodeId);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post(
        apiUrl(`/api/managed-nodes/admin/reboot/${nodeId}`),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setProviderMessage({ 
        type: 'success', 
        text: `✅ Reboot initiated for ${username} (ICOE) - Node will be back online in ~2-5 minutes` 
      });
      
      // Refresh data
      loadNodes(token!);
    } catch (error: any) {
      setProviderMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || `Failed to reboot node` 
      });
    } finally {
      setRebooting(null);
    }
  };

  const handleDeleteNode = async (nodeId: string, username: string, instanceId: string, provider: string) => {
    const providerName = getProviderDisplayName(provider);
    if (!confirm(`⚠️ DELETE MANAGED NODE?\n\nUser: ${username}\nInstance ID: ${instanceId}\nProvider: ${providerName}\n\nThis will:\n• Cancel the ${providerName} VPS instance\n• Delete the node from the database\n• This action CANNOT be undone\n\nContinue?`)) {
      return;
    }
    
    setDeleting(nodeId);
    const token = localStorage.getItem('token');
    
    try {
      await axios.delete(
        apiUrl(`/api/managed-nodes/${nodeId}`),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setProviderMessage({ 
        type: 'success', 
        text: `✅ Managed node deleted for ${username}` 
      });
      
      // Refresh data
      loadNodes(token!);
      loadSubscribersNeedingVPS(token!);
    } catch (error: any) {
      setProviderMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || `Failed to delete node` 
      });
    } finally {
      setDeleting(null);
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.push('/dashboard')}
            className="mining-btn mb-4 px-4 py-2"
          >
            ← Back to Dashboard
          </button>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">🖥️ Managed Nodes Settings</h1>
          <p className="text-gray-400">Configure VPS provisioning settings for managed nodes</p>
        </div>

        {/* Provider Settings */}
        <div className="mining-card mb-6">
          <div className="binance-card-header">
            <h2 className="text-xl font-bold">🌐 VPS Provider Settings</h2>
          </div>
          <div className="p-6">
            <p className="text-gray-400 text-sm mb-6">
              Select which cloud provider to use for new managed node provisioning. New subscriptions will automatically use the selected provider.
            </p>

            {/* Default Provider Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Default VPS Provider
              </label>
              <select
                value={defaultProvider}
                onChange={(e) => setDefaultProvider(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded focus:outline-none focus:border-yellow-500 text-white text-lg font-semibold"
              >
                <option value="contabo">🇩🇪 Contabo (Germany - Monthly)</option>
                <option value="cloudblast">🇳🇱 Cloudblast (Amsterdam - Hourly)</option>
                <option value="digitalocean">🌊 DigitalOcean (Global - Hourly)</option>
              </select>
              <p className="text-gray-400 text-xs mt-2">
                This provider will be used for all new managed node subscriptions
              </p>
            </div>

            {/* Provider Status Grid */}
            {!loadingProviders && providers.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {providers.filter((p: any) => p.name !== 'ovhcloud').map((provider: any) => (
                  <div
                    key={provider.name}
                    className={`border rounded-lg p-4 ${
                      provider.configured
                        ? 'bg-green-500 bg-opacity-5 border-green-500/30'
                        : 'bg-red-500 bg-opacity-5 border-red-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-white capitalize">{provider.name}</h3>
                      <span className={`text-xs px-2 py-1 rounded font-bold ${
                        provider.configured
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {provider.configured ? '✅ Ready' : '❌ Not Configured'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mb-3">{provider.description}</p>
                    <button
                      onClick={() => handleTestProvider(provider.name)}
                      disabled={!provider.configured || testingProvider === provider.name}
                      className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {testingProvider === provider.name ? '⏳ Testing...' : '🔌 Test Connection'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Provider Message */}
            {providerMessage && (
              <div className={`p-4 rounded mb-4 ${
                providerMessage.type === 'success'
                  ? 'bg-green-500 bg-opacity-10 border border-green-500 text-green-500'
                  : 'bg-red-500 bg-opacity-10 border border-red-500 text-red-500'
              }`}>
                {providerMessage.text}
              </div>
            )}

            {/* Save Button */}
            <button
              onClick={handleSaveDefaultProvider}
              disabled={savingProvider}
              className="w-full mining-btn px-6 py-3 font-bold disabled:opacity-50"
            >
              {savingProvider ? 'Saving...' : '💾 Save Default Provider'}
            </button>

            {/* Info Box */}
            <div className="mt-4 bg-blue-500 bg-opacity-10 border border-blue-500/30 rounded-lg p-4">
              <p className="text-blue-400 text-sm font-semibold mb-2">ℹ️ Multi-Provider Support</p>
              <p className="text-gray-300 text-xs leading-relaxed">
                <strong>Contabo</strong> (monthly billing, Germany), <strong>Cloudblast</strong> (hourly billing, Amsterdam), and <strong>DigitalOcean</strong> (hourly billing, global) all support full auto-provisioning. Existing nodes continue using their original provider. Only new subscriptions use the selected default provider.
              </p>
            </div>
          </div>
        </div>

        {/* DigitalOcean Droplet Size Configuration */}
        <div className="mining-card mb-6">
          <div className="binance-card-header">
            <h2 className="text-xl font-bold">🌊 DigitalOcean Product Settings</h2>
          </div>
          <div className="p-6">
            <p className="text-gray-400 text-sm mb-6">
              Configure the default DigitalOcean droplet size for managed nodes. Changes only affect new provisioning.
            </p>

            {/* Droplet Size Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Default Droplet Size
              </label>
              <select
                value={digitaloceanProduct}
                onChange={(e) => setDigitaloceanProduct(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded focus:outline-none focus:border-cyan-500 text-white text-lg font-semibold"
              >
                <option value="s-1vcpu-1gb">💧 1 vCPU / 1GB RAM / 25GB SSD ($6/mo)</option>
                <option value="s-1vcpu-2gb">💧💧 1 vCPU / 2GB RAM / 50GB SSD ($12/mo) - Recommended</option>
                <option value="s-2vcpu-4gb">💧💧💧 2 vCPU / 4GB RAM / 80GB SSD ($24/mo)</option>
              </select>
              <p className="text-gray-400 text-xs mt-2">
                <strong className="text-yellow-500">⚠️ Important:</strong> 2GB RAM minimum is recommended for ITC node compilation. 1GB may fail during build.
              </p>
            </div>

            {/* Provider Settings Message */}
            {providerSettingsMessage && (
              <div className={`p-4 rounded mb-4 ${
                providerSettingsMessage.type === 'success'
                  ? 'bg-green-500 bg-opacity-10 border border-green-500 text-green-500'
                  : 'bg-red-500 bg-opacity-10 border border-red-500 text-red-500'
              }`}>
                {providerSettingsMessage.text}
              </div>
            )}

            {/* Save Button */}
            <button
              onClick={handleSaveProviderSettings}
              disabled={savingProviderSettings}
              className="w-full mining-btn px-6 py-3 font-bold disabled:opacity-50"
            >
              {savingProviderSettings ? 'Saving...' : '💾 Save DigitalOcean Settings'}
            </button>

            {/* Cost Comparison */}
            <div className="mt-4 bg-cyan-500 bg-opacity-10 border border-cyan-500/30 rounded-lg p-4">
              <p className="text-cyan-400 text-sm font-semibold mb-2">💰 Hourly Billing</p>
              <p className="text-gray-300 text-xs leading-relaxed">
                DigitalOcean uses hourly billing. You only pay for what you use. Droplets can be destroyed and recreated easily. <strong>2GB droplet is recommended</strong> to ensure successful ITC compilation.
              </p>
            </div>
          </div>
        </div>

        {/* Recover Orphaned Instances Button */}
        <div className="mb-6 flex justify-center">
          <button
            onClick={handleRecoverOrphaned}
            disabled={recovering}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-blue-500/50"
          >
            {recovering ? '🔄 Scanning All Providers...' : '🔍 Rescan Orphaned Nodes (Multi-Provider)'}
          </button>
        </div>

        {/* Subscribers Needing VPS Provisioning */}
        {subscribersNeedingVPS.length > 0 && (
          <div className="mining-card mb-6">
            <div className="binance-card-header">
              <h2 className="text-xl font-bold">⚠️ Subscribers Need VPS Provisioning ({subscribersNeedingVPS.length})</h2>
            </div>
            <div className="p-6">
              <div className="bg-orange-500 bg-opacity-10 border border-orange-500 rounded-lg p-4 mb-4">
                <p className="text-orange-500 text-sm font-semibold mb-2">👥 Action Required</p>
                <p className="text-gray-300 text-sm">
                  These subscribers have paid for managed VPS but don't have a node provisioned yet. Click "🚀 Provision VPS" to create their server.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left p-3 font-bold text-yellow-500">Username</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Tier</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Wallet Address</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Subscription Expires</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscribersNeedingVPS.map((sub: any) => (
                      <tr key={sub.username} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors bg-orange-500 bg-opacity-5">
                        <td className="p-3">
                          <div className="font-mono text-white font-bold">{sub.username}</div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            sub.tier_name === 'ELITE' ? 'bg-purple-500/20 text-purple-400' :
                            sub.tier_name === 'PREMIUM' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-green-500/20 text-green-400'
                          }`}>
                            {sub.tier_name}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="font-mono text-xs text-gray-400">
                            {sub.wallet_address ? `${sub.wallet_address.substring(0, 12)}...` : 'N/A'}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="text-xs text-gray-300">
                            {new Date(sub.end_date).toLocaleDateString()}
                          </div>
                          <div className="text-xs text-gray-500">
                            {new Date(sub.end_date).toLocaleTimeString()}
                          </div>
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => handleProvisionVPS(sub.username)}
                            disabled={provisioning === sub.username}
                            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded text-sm font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            {provisioning === sub.username ? '⏳ Provisioning...' : '🚀 Provision VPS'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* All Managed Nodes Table */}
        <div className="mining-card mb-6">
          <div className="binance-card-header">
            <h2 className="text-xl font-bold">🖥️ All Managed Nodes ({nodes.length})</h2>
          </div>
          <div className="p-6">
            {loadingNodes ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500 mx-auto mb-2"></div>
                <p className="text-gray-400 text-sm">Loading nodes...</p>
              </div>
            ) : nodes.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                No managed nodes provisioned yet
              </div>
            ) : (
              <>
                {/* Search and Filter Controls */}
                <div className="mb-6 space-y-4">
                  {/* Search Input */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="🔍 Search by username..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 transition-colors"
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Status Filter Tabs */}
                  <div className="flex flex-wrap gap-2">
                    {[
                      { key: 'all', label: 'All', count: nodes.length },
                      { key: 'online', label: 'Online', count: nodes.filter(n => n.status === 'online').length },
                      { key: 'syncing', label: 'Syncing', count: nodes.filter(n => n.status === 'syncing').length },
                      { key: 'installing', label: 'Installing', count: nodes.filter(n => n.status === 'installing').length },
                      { key: 'provisioning', label: 'Provisioning', count: nodes.filter(n => n.status === 'provisioning').length },
                      { key: 'allocating', label: 'Allocating', count: nodes.filter(n => n.status === 'allocating').length },
                      { key: 'error', label: 'Error', count: nodes.filter(n => n.status === 'error').length },
                      { key: 'deleted', label: 'Deleted', count: nodes.filter(n => n.status === 'deleted').length },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setStatusFilter(tab.key)}
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                          statusFilter === tab.key
                            ? 'bg-gradient-to-r from-yellow-600 to-orange-600 text-white shadow-lg'
                            : 'bg-gray-800/50 text-gray-400 hover:bg-gray-700/50 border border-gray-700'
                        }`}
                      >
                        {tab.label} ({tab.count})
                      </button>
                    ))}
                  </div>
                </div>

                {/* Display filtered results */}
                {nodes.filter(node => {
                  if (statusFilter !== 'all' && node.status !== statusFilter) return false;
                  if (searchTerm && !node.username.toLowerCase().includes(searchTerm.toLowerCase())) return false;
                  return true;
                }).length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <div className="text-4xl mb-4">🔍</div>
                    <p className="text-lg font-bold mb-2">No nodes found</p>
                    <p className="text-sm">Try adjusting your filters or search term</p>
                  </div>
                ) : (
                <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left p-3 font-bold text-yellow-500">Username</th>
                      <th className="text-left p-3 font-bold text-yellow-500">IP Address</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Status</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Heartbeat</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Tier</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Provider</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Sub Expires</th>
                      <th className="text-left p-3 font-bold text-yellow-500">VPS Expires</th>
                      <th className="text-left p-3 font-bold text-yellow-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nodes
                      .filter(node => {
                        // Apply status filter
                        if (statusFilter !== 'all' && node.status !== statusFilter) {
                          return false;
                        }
                        // Apply search filter
                        if (searchTerm && !node.username.toLowerCase().includes(searchTerm.toLowerCase())) {
                          return false;
                        }
                        return true;
                      })
                      .map((node) => (
                      <tr key={node.id} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                        <td className="p-3">
                          <div className="font-mono text-white">{node.username}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-mono text-gray-300">
                            {node.ip_address || <span className="text-gray-500 italic">Provisioning...</span>}
                          </div>
                          {node.p2p_endpoint && node.ip_address && (
                            <div className="text-xs text-gray-500 mt-1">{node.p2p_endpoint}</div>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            node.status === 'online' ? 'bg-green-500/20 text-green-400' :
                            node.status === 'provisioning' ? 'bg-blue-500/20 text-blue-400' :
                            node.status === 'syncing' ? 'bg-yellow-500/20 text-yellow-400' :
                            node.status === 'error' ? 'bg-red-500/20 text-red-400' :
                            'bg-gray-500/20 text-gray-400'
                          }`}>
                            {node.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-3">
                          {node.last_heartbeat ? (
                            <div className="text-xs space-y-1">
                              {node.blocks !== null && node.blocks !== undefined && (
                                <div className="text-blue-400">
                                  📦 {node.blocks.toLocaleString()} blocks
                                </div>
                              )}
                              {node.peers !== null && node.peers !== undefined && (
                                <div className="text-green-400">
                                  👥 {node.peers} peers
                                </div>
                              )}
                              <div className="text-gray-500">
                                ⏱️ {(() => {
                                  const now = new Date();
                                  const lastHb = new Date(node.last_heartbeat);
                                  const diffMs = now.getTime() - lastHb.getTime();
                                  const diffMins = Math.floor(diffMs / 60000);
                                  if (diffMins < 1) return 'Just now';
                                  if (diffMins === 1) return '1 min ago';
                                  if (diffMins < 60) return `${diffMins} mins ago`;
                                  const diffHours = Math.floor(diffMins / 60);
                                  if (diffHours === 1) return '1 hour ago';
                                  return `${diffHours} hours ago`;
                                })()}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-500 text-xs italic">No heartbeat</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`text-sm font-bold ${
                            node.subscription_tier === 'No Active Sub' ? 'text-red-400' :
                            node.subscription_tier === 'ELITE' ? 'text-purple-400' :
                            node.subscription_tier === 'PREMIUM' ? 'text-blue-400' :
                            'text-green-400'
                          }`}>
                            {node.subscription_tier}
                          </span>
                        </td>
                        <td className="p-3">
                          {(() => {
                            const provider = (node as any).provider || 'contabo';
                            const badgeConfig = {
                              contabo: { emoji: '🇩🇪', name: 'Contabo', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
                              cloudblast: { emoji: '🇳🇱', name: 'Cloudblast', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
                              digitalocean: { emoji: '🌊', name: 'DigitalOcean', color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' },
                              ovhcloud: { emoji: '🌍', name: 'OVHcloud', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' }
                            };
                            const config = badgeConfig[provider as keyof typeof badgeConfig] || badgeConfig.contabo;
                            return (
                              <span className={`px-2 py-1 rounded text-xs font-bold border ${config.color}`}>
                                {config.emoji} {config.name}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="p-3">
                          {node.subscription_end ? (
                            <div className="text-xs">
                              <div className="text-gray-300">
                                {new Date(node.subscription_end).toLocaleDateString()}
                              </div>
                              <div className="text-gray-500">
                                {new Date(node.subscription_end).toLocaleTimeString()}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-500 text-xs italic">N/A</span>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="text-xs">
                            <div className="text-gray-300">
                              {new Date(node.expires_at).toLocaleDateString()}
                            </div>
                            <div className="text-gray-500">
                              {new Date(node.expires_at).toLocaleTimeString()}
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex gap-2 flex-wrap">
                            {/* Reprovision button for DELETED nodes with active subscription */}
                            {node.status === 'deleted' && node.subscription_end && new Date(node.subscription_end) > new Date() ? (
                              <button
                                onClick={() => handleProvisionVPS(node.username)}
                                disabled={provisioning === node.username}
                                className="px-3 py-1 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white rounded text-xs font-bold transition-all disabled:opacity-50 whitespace-nowrap shadow-lg"
                                title="Reprovision VPS for this subscriber"
                              >
                                {provisioning === node.username ? '⏳ Reprovisioning...' : '🔄 Reprovision VPS'}
                              </button>
                            ) : (
                              <>
                                {!node.node_id && node.ip_address && (
                                  <button
                                    onClick={() => handleManualRegister(node.id, node.username)}
                                    disabled={registering === node.id}
                                    className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                                    title="Manually register as P2P node"
                                  >
                                    {registering === node.id ? '⏳' : '✅ Register'}
                                  </button>
                                )}
                                <button
                                  onClick={() => handleRefreshNode(node.id, node.username)}
                                  disabled={refreshing === node.id}
                                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                                  title={`Refresh IP and status from ${getProviderDisplayName(node.provider || 'contabo')}`}
                                >
                                  {refreshing === node.id ? '⏳' : '🔄 Refresh'}
                                </button>
                                {/* Reboot button - only for online/syncing nodes */}
                                {node.status !== 'deleted' && node.status !== 'error' && (
                                  <button
                                    onClick={() => handleRebootNode(node.id, node.username, node.provider || 'contabo')}
                                    disabled={rebooting === node.id}
                                    className="px-3 py-1 bg-gradient-to-r from-orange-600 to-yellow-600 hover:from-orange-700 hover:to-yellow-700 text-white rounded text-xs font-bold transition-all disabled:opacity-50 whitespace-nowrap shadow-lg"
                                    title="Reboot node via provider API (ICOE)"
                                  >
                                    {rebooting === node.id ? '⏳ Rebooting...' : '🔄 Reboot (ICOE)'}
                                  </button>
                                )}
                              </>
                            )}
                            <button
                              onClick={() => handleDeleteNode(node.id, node.username, node.instance_id, node.provider || 'contabo')}
                              disabled={deleting === node.id}
                              className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                            >
                              {deleting === node.id ? '⏳' : '🗑️ Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Documentation */}
        <div className="mining-card">
          <div className="binance-card-header">
            <h2 className="text-xl font-bold">📚 Documentation</h2>
          </div>
          <div className="p-6 space-y-4 text-gray-300 text-sm">
            <div>
              <h3 className="font-bold text-yellow-500 mb-2">📦 Automated Provisioning:</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-400">
                <li><strong>No custom image required!</strong> ITC node builds automatically from source</li>
                <li>Cloud-init installs dependencies, clones repo, compiles binaries</li>
                <li>Full build process takes ~15-25 minutes on first boot</li>
                <li>Blockchain sync begins automatically after compilation</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-yellow-500 mb-2">⚡ Custom Image (Optional):</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-400">
                <li>Use custom image to skip compilation and reduce boot time to ~5 minutes</li>
                <li>Image must be &lt;25GB and support cloud-init</li>
                <li>Should contain pre-compiled ITC binaries (no blockchain data)</li>
                <li>Leave blank to use Ubuntu 22.04 base + auto-build</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-yellow-500 mb-2">🖥️ Product Options:</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-400">
                <li><strong>V91 (NVMe):</strong> 75GB storage, faster performance, recommended</li>
                <li><strong>V92 (SSD):</strong> 150GB storage, fallback if V91 unavailable</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-yellow-500 mb-2">🔧 Auto-Configuration:</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-400">
                <li>Root password: <code className="bg-gray-800 px-2 py-1 rounded">interchained_mm0420$$$</code></li>
                <li>Port: 17333 (ITC P2P), 8332 (RPC)</li>
                <li>Build from source: gcc-13, Ubuntu PPA toolchain</li>
                <li>Node auto-registers in INOP when blockchain fully syncs</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
