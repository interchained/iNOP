'use client';

import { apiUrl } from '../../../lib/api';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import Footer from '../../components/Footer';
import MobileBottomNav from '../../components/MobileBottomNav';
import LoadingScreen from '../../components/LoadingScreen';
import PricingHero3D from '../../components/PricingHero3D';
import gsap from 'gsap';

interface Tier {
  id: string;
  name: string;
  duration_days: number;
  price_usd: number;
  points_boost_percentage: number;
  daily_airdrop_amount: number;
  max_nodes: number;
  is_active: boolean;
}

export default function PricingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [pointsConfig, setPointsConfig] = useState<any>(null);

  useEffect(() => {
    loadTiers();
    loadPointsConfig();
  }, []);

  useEffect(() => {
    if (!loading) {
      gsap.fromTo(
        '.hero-title',
        { opacity: 0, y: -50 },
        { opacity: 1, y: 0, duration: 1, ease: 'power3.out' }
      );

      gsap.fromTo(
        '.pricing-card',
        { opacity: 0, scale: 0.9 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.8,
          stagger: 0.15,
          delay: 0.3,
          ease: 'power3.out',
        }
      );
    }
  }, [loading]);

  const loadTiers = async () => {
    try {
      const res = await axios.get(apiUrl('/api/subscriptions/tiers'));
      setTiers(res.data.tiers || []);
    } catch (err) {
      console.error('Failed to load tiers', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPointsConfig = async () => {
    try {
      const res = await axios.get(apiUrl('/api/points/public/summary'));
      setPointsConfig(res.data);
    } catch (err) {
      console.error('Failed to load points config', err);
    }
  };

  const handleSelectPlan = (tierId: string) => {
    router.push(`/subscribe?tier=${tierId}`);
  };

  if (loading) return <LoadingScreen onDismiss={() => setLoading(false)} />;

  const activeTiers = tiers.filter((t) => t.is_active);
  const maxBoost = activeTiers.length > 0 
    ? Math.max(...activeTiers.map(t => t.points_boost_percentage))
    : 5;

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      <AnimatedPatternBackground />

      <div className="container mx-auto px-6 py-12 relative z-10 pb-32">
        <div className="max-w-7xl mx-auto">
          {/* Hype Hero Section */}
          <div className="text-center mb-20">
            <div className="inline-block mb-6">
              <div className="px-6 py-2 bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border border-yellow-500/50 rounded-full backdrop-blur-sm">
                <span className="text-yellow-400 font-bold">💎 PREMIUM NODE OPERATOR TIERS</span>
              </div>
            </div>

            <PricingHero3D />
            
            <h1 className="hero-title text-5xl md:text-7xl font-bold mb-6 leading-tight">
              <span className="bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 bg-clip-text text-transparent">
                Multiply Your Earnings
              </span>
              <br />
              <span className="text-white">
                Unlock Maximum Rewards
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-100 max-w-3xl mx-auto mb-6 leading-relaxed">
              Join elite node operators earning <strong className="text-yellow-400">up to {maxBoost}% more IGP</strong>, 
              claiming <strong className="text-cyan-400">daily ITC airdrops</strong>, and scaling from <strong className="text-green-400">5 to unlimited nodes</strong>
            </p>
            
            <div className="flex flex-wrap justify-center gap-6 mb-8 max-w-4xl mx-auto">
              <div className="flex items-center gap-2 bg-gray-900/50 px-4 py-2 rounded-lg border border-yellow-500/30">
                <span className="text-2xl">⚡</span>
                <span className="text-white font-semibold">Instant Activation</span>
              </div>
              <div className="flex items-center gap-2 bg-gray-900/50 px-4 py-2 rounded-lg border border-yellow-500/30">
                <span className="text-2xl">🎁</span>
                <span className="text-white font-semibold">Tier-Based Airdrops</span>
              </div>
              <div className="flex items-center gap-2 bg-gray-900/50 px-4 py-2 rounded-lg border border-yellow-500/30">
                <span className="text-2xl">📈</span>
                <span className="text-white font-semibold">Up to {maxBoost}% IGP Boost</span>
              </div>
            </div>

            <p className="text-sm text-gray-200 max-w-2xl mx-auto mb-8">
              🔒 Secure cryptocurrency payments • 🚀 No setup fees • ⚡ Stack multiple subscriptions
            </p>
            
            <button
              onClick={() => router.push('/')}
              className="mining-btn px-6 py-3"
            >
              ← Back to Home
            </button>
          </div>

          {activeTiers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-6xl mx-auto mb-16">
              {activeTiers.map((tier, index) => {
                const isPopular = tier.name === 'VIP';
                const isElite = tier.name === 'ELITE';
                
                return (
                  <div
                    key={tier.id}
                    className={`pricing-card relative max-w-sm mx-auto ${
                      isElite
                        ? 'md:scale-110 md:z-10'
                        : ''
                    }`}
                  >
                    {isElite && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-yellow-500 to-yellow-600 text-black px-4 py-1 rounded-full text-sm font-bold">
                        MOST POPULAR
                      </div>
                    )}

                    <div
                      className={`h-full bg-gradient-to-br ${
                        isElite
                          ? 'from-yellow-900/30 to-yellow-950/30 border-2 border-yellow-500/50'
                          : isPopular
                          ? 'from-blue-900/30 to-blue-950/30 border border-blue-500/30'
                          : 'from-gray-900/30 to-gray-950/30 border border-gray-700/30'
                      } backdrop-blur-sm rounded-2xl p-8 shadow-2xl hover:scale-105 transition-all duration-300`}
                    >
                      <div className="text-center mb-8">
                        <h3 className={`text-3xl font-bold mb-2 ${
                          isElite ? 'text-yellow-400' : isPopular ? 'text-blue-400' : 'text-gray-100'
                        }`}>
                          {tier.name}
                        </h3>
                        <div className="text-5xl font-bold mb-2 text-white">
                          ${tier.price_usd}
                        </div>
                        <div className="text-gray-200">
                          for {tier.duration_days} days
                        </div>
                      </div>

                      <ul className="space-y-4 mb-8">
                        <li className="flex items-start gap-3">
                          <span className="text-green-400 mt-1">✓</span>
                          <span className="text-white">
                            <strong className="text-white">Up to {tier.max_nodes === 999 ? 'Unlimited' : tier.max_nodes} nodes</strong>
                          </span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="text-green-400 mt-1">✓</span>
                          <span className="text-white">
                            <strong className="text-yellow-400">+{tier.points_boost_percentage}% IGP Boost</strong> on all earnings
                          </span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="text-green-400 mt-1">✓</span>
                          <span className="text-white">
                            <strong className="text-cyan-400">{tier.daily_airdrop_amount} ITC</strong> daily airdrop
                          </span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="text-green-400 mt-1">✓</span>
                          <span className="text-white">
                            Real-time monitoring dashboard
                          </span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="text-green-400 mt-1">✓</span>
                          <span className="text-white">
                            Referral system ({pointsConfig?.referral_bonus_percentage || 10}% bonus)
                          </span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="text-green-400 mt-1">✓</span>
                          <span className="text-white">
                            Priority support
                          </span>
                        </li>
                        {isElite && (
                          <>
                            <li className="flex items-start gap-3">
                              <span className="text-yellow-400 mt-1">★</span>
                              <span className="text-yellow-300">
                                <strong>Unlimited</strong> node capacity
                              </span>
                            </li>
                            <li className="flex items-start gap-3">
                              <span className="text-yellow-400 mt-1">★</span>
                              <span className="text-yellow-300">
                                <strong>Maximum</strong> daily airdrops
                              </span>
                            </li>
                          </>
                        )}
                      </ul>

                      <button
                        onClick={() => handleSelectPlan(tier.id)}
                        className="mining-btn w-full"
                      >
                        Get Started
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center text-gray-200 py-16">
              <p className="text-xl">No subscription tiers available at the moment.</p>
              <p className="mt-4">Please check back later or contact support.</p>
            </div>
          )}

          <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-gray-900/50 to-gray-950/50 backdrop-blur-sm border border-yellow-500/30 rounded-2xl p-8 shadow-2xl">
              <h3 className="text-2xl font-bold mb-6 text-center text-yellow-400">
                Payment Methods
              </h3>
              <p className="text-gray-200 text-center mb-6">
                We accept cryptocurrency payments via <strong className="text-white">NowPayments</strong>
              </p>
              <div className="flex flex-wrap justify-center gap-4 mb-6">
                <div className="px-6 py-3 bg-gray-800/50 rounded-lg border border-gray-700">
                  <span className="text-yellow-400 font-bold">BTC</span> - Bitcoin
                </div>
                <div className="px-6 py-3 bg-gray-800/50 rounded-lg border border-gray-700">
                  <span className="text-blue-400 font-bold">ETH</span> - Ethereum
                </div>
                <div className="px-6 py-3 bg-gray-800/50 rounded-lg border border-gray-700">
                  <span className="text-green-400 font-bold">USDT</span> - Tether
                </div>
                <div className="px-6 py-3 bg-gray-800/50 rounded-lg border border-gray-700">
                  <span className="text-gray-200">+ more</span>
                </div>
              </div>
              <p className="text-sm text-gray-200 text-center">
                After payment confirmation, you'll receive a subscription token to activate your account and unlock all premium features.
              </p>
            </div>

            <div className="mt-12 bg-gradient-to-br from-blue-900/20 to-purple-900/20 backdrop-blur-sm border border-blue-500/20 rounded-2xl p-8">
              <h3 className="text-2xl font-bold mb-4 text-center text-blue-400">
                Why Subscribe?
              </h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">💎</span>
                  <div>
                    <h4 className="font-bold text-white mb-1">Earn More Rewards</h4>
                    <p className="text-gray-200 text-sm">
                      Up to {maxBoost}% IGP boost means higher earnings from the shared pool every day
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">🎁</span>
                  <div>
                    <h4 className="font-bold text-white mb-1">Daily Airdrops</h4>
                    <p className="text-gray-200 text-sm">
                      Claim guaranteed ITC airdrops every 24 hours based on your tier
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">📈</span>
                  <div>
                    <h4 className="font-bold text-white mb-1">Scale Your Operation</h4>
                    <p className="text-gray-200 text-sm">
                      Run multiple nodes to maximize your earning potential
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">🚀</span>
                  <div>
                    <h4 className="font-bold text-white mb-1">Priority Support</h4>
                    <p className="text-gray-200 text-sm">
                      Get faster responses and dedicated assistance from our team
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 bg-gradient-to-br from-gray-900/50 to-gray-950/50 backdrop-blur-sm border border-gray-700/30 rounded-2xl p-8">
              <h3 className="text-2xl font-bold mb-8 text-center text-white">
                Frequently Asked Questions
              </h3>
              <div className="space-y-6 text-left max-w-3xl mx-auto">
                <div>
                  <h4 className="font-bold text-white mb-2">💳 What payment methods do you accept?</h4>
                  <p className="text-gray-200 text-sm">
                    We accept cryptocurrency payments via NowPayments, including Bitcoin (BTC), Ethereum (ETH), Tether (USDT), and many other popular cryptocurrencies.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2">🔄 How do subscriptions work?</h4>
                  <p className="text-gray-200 text-sm">
                    Subscriptions are time-limited based on the tier you choose (30, 60, or 90 days). After your subscription expires, you can renew it to continue enjoying premium benefits. Your nodes will continue to operate, but you'll lose the IGP boost and daily airdrops.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2">📈 How much can I earn?</h4>
                  <p className="text-gray-200 text-sm">
                    Earnings depend on your node's uptime, subscription tier, and the daily pool balance. Use our <strong className="text-yellow-400">Earnings Calculator</strong> on the home page to estimate your potential rewards based on real-time network data.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2">🎁 When can I claim daily airdrops?</h4>
                  <p className="text-gray-200 text-sm">
                    Premium subscribers can claim daily airdrops every 24 hours from their dashboard. You must have 2FA enabled and provide a valid ITC wallet address to receive airdrops.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2">🔐 Is my data secure?</h4>
                  <p className="text-gray-200 text-sm">
                    Yes! We use industry-standard security practices including bcrypt password hashing, JWT authentication, and optional 2FA (Two-Factor Authentication). We never store your cryptocurrency private keys.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2">🤝 Can I upgrade or downgrade my plan?</h4>
                  <p className="text-gray-200 text-sm">
                    Currently, subscriptions are purchased as separate time-limited packages. You can purchase a higher tier at any time, and the durations will stack. Contact support for special upgrade options.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-12 text-center">
              <p className="text-gray-200 mb-6">
                Still have questions? We're here to help!
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => router.push('/how-it-works')}
                  className="px-8 py-4 bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm rounded-lg font-bold text-lg transition-colors"
                >
                  Learn How It Works →
                </button>
                <button
                  onClick={() => router.push('/')}
                  className="px-8 py-4 bg-yellow-500/10 hover:bg-yellow-500/20 backdrop-blur-sm rounded-lg font-bold text-lg transition-colors border border-yellow-500/30 text-yellow-400"
                >
                  Use Earnings Calculator
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
      <div 
        style={{ visibility: 'hidden', minHeight: '130px', height: '130px' }}
        className="block md:hidden"
      >
        ⚡ Powered by Interchained
      </div>
      <MobileBottomNav />
    </div>
  );
}
