'use client';

import { apiUrl } from '../../../lib/api';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import AuthNavLinks from '../../components/AuthNavLinks';

export default function RecoverPurchase() {
  const router = useRouter();
  const [paymentId, setPaymentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [verificationData, setVerificationData] = useState<any>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!paymentId.trim()) {
      setError('Please enter your Payment ID, Order ID, or Invoice ID');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(false);
    
    try {
      const response = await axios.post(apiUrl('/api/subscriptions/public/verify-payment'), null, {
        params: { payment_id: paymentId.trim() }
      });
      
      setVerificationData(response.data);
      
      if (response.data.verified) {
        setSuccess(true);
      } else {
        setError(response.data.message || 'Payment not completed yet');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to verify payment. Please check your Payment ID, Order ID, or Invoice ID.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = () => {
    if (verificationData?.token) {
      router.push(`/auth/register?token=${verificationData.token}`);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-yellow-900/20" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,215,0,0.05),transparent_50%)]" />
      
      <div className="max-w-md w-full relative z-10">
        <div className="text-center mb-8">
          <div className="inline-block p-4 rounded-full bg-yellow-500/10 backdrop-blur-sm border border-yellow-500/20 mb-4">
            <svg className="w-12 h-12 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Recover Your Purchase</h1>
          <p className="text-gray-400">
            Verify your payment and get your subscription token
          </p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-8 shadow-2xl">
          {!success ? (
            <form onSubmit={handleVerify} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Payment / Order / Invoice ID
                </label>
                <input
                  type="text"
                  value={paymentId}
                  onChange={(e) => setPaymentId(e.target.value)}
                  placeholder="Enter your payment, order, or invoice ID"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-500/50 focus:border-yellow-500/50 transition-all"
                  disabled={loading}
                />
                <p className="mt-2 text-xs text-gray-500">
                  You can find this in your payment confirmation email or on the NowPayments page
                </p>
              </div>

              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <p className="text-sm text-red-400">{error}</p>
                  {verificationData?.invoice_url && (
                    <a 
                      href={verificationData.invoice_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-yellow-400 hover:text-yellow-300 underline mt-2 inline-block"
                    >
                      Complete your payment →
                    </a>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-bold rounded-xl transition-all duration-300 shadow-lg shadow-yellow-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Verifying...
                  </span>
                ) : (
                  'Verify Payment'
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-xl">
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-green-400 font-semibold mb-1">Payment Verified!</p>
                    <p className="text-sm text-gray-300">
                      Your {verificationData.tier_name} subscription has been confirmed.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/30 rounded-xl p-4 border border-yellow-500/20">
                <label className="block text-xs text-gray-400 mb-2">Your Registration Token</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 bg-black/50 rounded-lg text-yellow-400 text-sm font-mono break-all">
                    {verificationData.token}
                  </code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(verificationData.token);
                    }}
                    className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
                    title="Copy token"
                  >
                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleRegister}
                  className="w-full px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-bold rounded-xl transition-all duration-300 shadow-lg shadow-yellow-500/20"
                >
                  Continue to Registration →
                </button>
                
                <p className="text-xs text-gray-500 text-center">
                  You'll be automatically assigned to the admin referrer and receive your subscription benefits
                </p>
              </div>
            </div>
          )}
        </div>

        <AuthNavLinks
          links={success ? [
            { label: 'Back to Login', href: '/auth/login', icon: '🔐', variant: 'secondary' },
            { label: 'Docs', href: '/docs/node-setup', icon: '📄', variant: 'secondary' },
          ] : [
            { label: 'Subscribe Now', href: '/subscribe', icon: '💎', variant: 'accent' },
            { label: 'Register with Code', href: '/auth/register', icon: '🎫', variant: 'secondary' },
            { label: 'Back to Login', href: '/auth/login', icon: '🔐', variant: 'primary' },
            { label: 'Docs', href: '/docs/node-setup', icon: '📄', variant: 'secondary' },
          ]}
        />

        <div className="mt-8 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
          <p className="text-sm text-blue-300 mb-2">
            <span className="font-semibold">Having trouble?</span>
          </p>
          <ul className="text-xs text-gray-400 space-y-1">
            <li>• Check your email for the Payment ID, Order ID, or Invoice ID</li>
            <li>• Make sure your payment is complete</li>
            <li>• Any of these IDs will work to recover your purchase</li>
            <li>• Contact support if issues persist</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
