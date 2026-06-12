'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { gsap } from 'gsap';
import Footer from '../../components/Footer';
import AuthNavLinks from '../../components/AuthNavLinks';

interface SubscriptionTier {
  id: string;
  name: string;
  duration_days: number;
  price_usd: number;
  points_boost_percentage: number;
  daily_airdrop_amount: number;
  max_nodes?: number;
  benefits?: string;
}

export default function SubscribePage() {
  const [tiers, setTiers] = useState<SubscriptionTier[]>([]);
  const [selectedTier, setSelectedTier] = useState<string | null>(null);
  const [currency, setCurrency] = useState('usdtbsc');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [purchaseData, setPurchaseData] = useState<any>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  

  useEffect(() => {
    // Check for tier parameter in URL first
    const params = new URLSearchParams(window.location.search);
    const tierParam = params.get('tier');
    if (tierParam) {
      setSelectedTier(tierParam);
    }
    fetchTiers(tierParam);
  }, []);

  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 50, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: "power3.out" }
      );
    }
  }, []);

  const fetchTiers = async (urlTier: string | null) => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/subscriptions/tiers`);
      setTiers(response.data.tiers || []);
      // Only set default tier if no tier was provided in URL
      if (!urlTier && response.data.tiers && response.data.tiers.length > 0) {
        setSelectedTier(response.data.tiers[0].id);
      }
    } catch (err) {
      console.error('Error fetching tiers:', err);
      setError('Failed to load subscription plans');
    }
  };

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handlePurchase = async () => {
    if (!selectedTier) return;

    // Validate email
    if (!email.trim()) {
      setEmailError('Email address is required');
      return;
    }

    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');
    setEmailError('');

    try {
      const response = await axios.post(
        `${getApiUrl()}/api/subscriptions/public/purchase?tier_id=${selectedTier}&currency=${currency}`,
        { email: email.trim() }
      );

      setPurchaseData(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Purchase failed. Please try again.');
      console.error('Purchase error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (purchaseData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-yellow-500 opacity-10 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500 opacity-10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="mining-card w-full max-w-2xl shadow-2xl relative z-10 mb-6 overflow-hidden">
          {/* Invoice Header */}
          <div className="bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border-b border-yellow-500/30 p-6 md:p-8 text-center">
            <div className="inline-block p-3 bg-green-500/20 rounded-full mb-3 border-2 border-green-500">
              <span className="text-4xl">✅</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-2">PAYMENT INVOICE</h1>
            <p className="text-gray-400 text-sm">Subscription Payment Created</p>
            <p className="text-xs text-gray-500 mt-1">{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>

          {/* Invoice Body */}
          <div className="p-6 md:p-8 space-y-6">
            {/* Subscription Details */}
            <div className="text-center">
              <h2 className="text-xl font-bold text-yellow-500 mb-4">SUBSCRIPTION DETAILS</h2>
              <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-xl p-6 border border-gray-700/50 space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-gray-700">
                  <span className="text-gray-400 text-sm uppercase tracking-wide">Plan</span>
                  <span className="text-white font-bold text-lg">{purchaseData.tier_name}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-gray-700">
                  <span className="text-gray-400 text-sm uppercase tracking-wide">Duration</span>
                  <span className="text-white font-semibold">{purchaseData.duration_days} Days</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="text-yellow-400 text-base uppercase tracking-wide font-bold">Total Amount</span>
                  <span className="text-yellow-400 font-bold text-2xl">${purchaseData.price_usd} USD</span>
                </div>
              </div>
            </div>

            {/* Important Instructions - Centered */}
            <div className="text-center">
              <div className="inline-block bg-yellow-500/10 border-2 border-yellow-500/30 rounded-xl p-6 max-w-lg">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <span className="text-2xl">⚠️</span>
                  <h3 className="text-lg font-bold text-yellow-500">IMPORTANT INSTRUCTIONS</h3>
                </div>
                <ol className="text-left text-sm text-gray-300 space-y-3 mb-4">
                  <li className="flex gap-3">
                    <span className="text-yellow-400 font-bold flex-shrink-0">1.</span>
                    <span>Complete your payment using the button below</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="text-yellow-400 font-bold flex-shrink-0">2.</span>
                    <span>Save your <strong className="text-yellow-400">Payment ID</strong> or <strong className="text-yellow-400">Invoice ID</strong> from NowPayments</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="text-yellow-400 font-bold flex-shrink-0">3.</span>
                    <span>After payment completes, visit the <strong className="text-yellow-400">Recovery Portal</strong> to get your registration token</span>
                  </li>
                </ol>
                <div className="pt-3 border-t border-yellow-500/20">
                  <p className="text-xs text-gray-400 flex items-center justify-center gap-2">
                    <span>🔒</span>
                    <span>For security, your registration token is only provided after payment verification</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 pt-4">
              <a
                href={purchaseData.payment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mining-btn w-full py-4 text-center text-lg font-bold"
              >
                🚀 Proceed to Payment
              </a>

              <Link
                href="/recover-purchase"
                className="w-full py-4 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-green-500/20 text-center block"
              >
                ✅ I've Paid - Get My Token
              </Link>

              <button
                onClick={() => {
                  setPurchaseData(null);
                  setError('');
                }}
                className="w-full py-3 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 rounded-xl transition-colors border border-gray-600"
              >
                ← Cancel & Go Back
              </button>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    );
  }

  const selectedTierData = tiers.find(t => t.id === selectedTier);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-yellow-500 opacity-10 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500 opacity-10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
      </div>

      <div ref={cardRef} className="mining-card w-full max-w-md p-6 md:p-8 shadow-2xl relative z-10 mb-6">
        <div className="text-center mb-6 md:mb-8">
          <div className="inline-block p-3 md:p-4 bg-yellow-500 rounded-xl mb-4 shadow-xl">
            <span className="text-4xl md:text-5xl">💎</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold gradient-text mb-2">
            Subscribe & Register
          </h1>
          <p className="text-gray-400 text-sm md:text-base">
            Skip the invite queue - subscribe now!
          </p>
        </div>

        <div className="space-y-4 md:space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Choose Your Plan
            </label>
            <select
              value={selectedTier || ''}
              onChange={(e) => setSelectedTier(e.target.value)}
              className="mining-input w-full"
            >
              {tiers.map(tier => (
                <option key={tier.id} value={tier.id}>
                  {tier.name} - ${tier.price_usd} ({tier.duration_days} days)
                </option>
              ))}
            </select>
          </div>

          {selectedTierData && (
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <h3 className="text-lg font-bold text-yellow-500 mb-3">✨ Subscription Benefits</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li className="flex items-start gap-2">
                  <span className="text-green-500">✓</span>
                  <span><strong>{selectedTierData.points_boost_percentage}% IGP Boost</strong> on all earnings</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">✓</span>
                  <span><strong>Daily Airdrop</strong> ({selectedTierData.daily_airdrop_amount} IGP/day)</span>
                </li>
                {selectedTierData.max_nodes && (
                  <li className="flex items-start gap-2">
                    <span className="text-cyan-400">🖥️</span>
                    <span><strong>Up to {selectedTierData.max_nodes} Nodes</strong></span>
                  </li>
                )}
                <li className="flex items-start gap-2">
                  <span className="text-green-500">✓</span>
                  <span><strong>Priority Support</strong> & exclusive features</span>
                </li>
                {selectedTierData.benefits && selectedTierData.benefits.split('\n').map((benefit: string, i: number) => (
                  benefit.trim() && (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-purple-400">✓</span>
                      <span>{benefit.trim()}</span>
                    </li>
                  )
                ))}
                <li className="flex items-start gap-2">
                  <span className="text-green-500">✓</span>
                  <span><strong>Skip Invite Queue</strong> - register immediately!</span>
                </li>
              </ul>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Payment Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mining-input w-full"
            >
              <option value="usdtbsc">USDT (BSC)</option>
              {/* V2: Uncomment to enable additional payment currencies */}
              {/* <option value="usdterc20">USDT (ERC20)</option>
              <option value="usdttrc20">USDT (TRC20)</option>
              <option value="btc">Bitcoin (BTC)</option>
              <option value="eth">Ethereum (ETH)</option>
              <option value="ltc">Litecoin (LTC)</option> */}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailError('');
              }}
              placeholder="your@email.com"
              className={`mining-input w-full ${emailError ? 'border-red-500' : ''}`}
              disabled={loading}
            />
            {emailError && (
              <p className="text-red-400 text-sm mt-1">{emailError}</p>
            )}
            <p className="text-gray-500 text-xs mt-1">
              📧 We'll send you the invoice with Payment ID and subscription details
            </p>
          </div>

          {error && (
            <div className="bg-red-900 bg-opacity-30 border border-red-500 text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            onClick={handlePurchase}
            disabled={loading || !selectedTier}
            className="mining-btn w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Processing...
              </span>
            ) : (
              '💳 Purchase Subscription'
            )}
          </button>

          <AuthNavLinks
            links={[
              { label: 'Recover Purchase', href: '/recover-purchase', icon: '🔍', variant: 'secondary' },
              { label: 'Register with Code', href: '/auth/register', icon: '🎫', variant: 'secondary' },
              { label: 'Sign In', href: '/auth/login', icon: '🔐', variant: 'primary' },
              { label: 'Docs', href: '/docs/node-setup', icon: '📄', variant: 'secondary' },
            ]}
          />
        </div>
      </div>

      <Footer />
    </div>
  );
}
