'use client';

import { apiUrl } from '../../../lib/api';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import TwoFactorSetup from '../../components/TwoFactorSetup';
import ChangePasswordModal from '../../components/ChangePasswordModal';
import ChangeUsernameModal from '../../components/ChangeUsernameModal';
import CustomizeInviteCodeModal from '../../components/CustomizeInviteCodeModal';

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [recoveryCodesCount, setRecoveryCodesCount] = useState(0);
  const [showTwoFactorSetup, setShowTwoFactorSetup] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showChangeUsername, setShowChangeUsername] = useState(false);
  const [showCustomizeCodeModal, setShowCustomizeCodeModal] = useState(false);
  const [referralStats, setReferralStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/auth/login');
      return;
    }
    
    setUser(JSON.parse(userData));
    fetch2FAStatus();
    fetchReferralStats();
  }, []);

  const fetch2FAStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(apiUrl('/api/auth/2fa/status'), {
        headers: { Authorization: `Bearer ${token}` }
      });

      setTwoFactorEnabled(response.data.enabled);
      setRecoveryCodesCount(response.data.recovery_codes_count);
    } catch (err) {
      console.error('Failed to fetch 2FA status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2FA = async () => {
    const password = prompt('Enter your password to disable 2FA:');
    if (!password) return;

    try {
      const token = localStorage.getItem('token');
      await axios.post(apiUrl('/api/auth/2fa/disable'),
        { password },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTwoFactorEnabled(false);
      setRecoveryCodesCount(0);
      alert('2FA has been disabled successfully');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to disable 2FA');
    }
  };

  const handleComplete2FASetup = () => {
    setShowTwoFactorSetup(false);
    fetch2FAStatus();
  };

  const fetchReferralStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(apiUrl('/api/auth/referral-stats'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReferralStats(response.data);
    } catch (err) {
      console.error('Failed to fetch referral stats:', err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%)' }}>
        <div className="text-center">
          <div style={{
            width: '48px',
            height: '48px',
            border: '3px solid rgba(240, 185, 11, 0.2)',
            borderTopColor: '#F0B90B',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p className="text-gray-400">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {showTwoFactorSetup && (
        <TwoFactorSetup
          onComplete={handleComplete2FASetup}
          onSkip={() => setShowTwoFactorSetup(false)}
        />
      )}

      {showChangePassword && (
        <ChangePasswordModal
          onClose={() => setShowChangePassword(false)}
          onSuccess={() => setShowChangePassword(false)}
        />
      )}

      {showChangeUsername && (
        <ChangeUsernameModal
          currentUsername={user?.username || ''}
          onClose={() => setShowChangeUsername(false)}
          onSuccess={(newUsername, newToken) => {
            // Username change successful - logout and redirect to login
            setShowChangeUsername(false);
            alert(`✅ Username changed to "${newUsername}"\n\nYou're being logged out for security. Please sign in again with your new username.`);
            
            // Clear all auth data
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            
            // Redirect to login page
            router.push('/auth/login');
          }}
        />
      )}

      <div className="min-h-screen p-4 md:p-8" style={{ background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%)' }}>
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => router.push('/dashboard')}
              style={{
                color: '#9CA3AF',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                marginBottom: '16px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#F0B90B'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#9CA3AF'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              Back to Dashboard
            </button>
            <h1 style={{
              fontSize: '32px',
              fontWeight: '700',
              background: 'linear-gradient(135deg, #F0B90B 0%, #FCD535 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '8px'
            }}>
              Account Settings
            </h1>
            <p style={{ color: '#9CA3AF', fontSize: '14px' }}>
              Manage your account preferences and security
            </p>
          </div>

          {/* Profile Section */}
          <div style={{
            background: 'rgba(28, 28, 30, 0.8)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '24px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #F0B90B 0%, #D4A000 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px'
              }}>
                👤
              </div>
              <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#fff', margin: 0 }}>
                Profile Information
              </h2>
            </div>

            <div style={{ display: 'grid', gap: '20px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ display: 'block', fontSize: '12px', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
                    Username
                  </label>
                  <button
                    onClick={() => setShowChangeUsername(true)}
                    style={{
                      padding: '6px 12px',
                      background: 'linear-gradient(135deg, #F0B90B 0%, #D4A000 100%)',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#000',
                      fontWeight: '600',
                      fontSize: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                  >
                    Edit
                  </button>
                </div>
                <div style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#fff',
                  padding: '12px 16px',
                  background: 'rgba(60, 60, 67, 0.6)',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.05)'
                }}>
                  {user?.username}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#9CA3AF', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
                  Email
                </label>
                <div style={{
                  fontSize: '16px',
                  color: '#E5E7EB',
                  padding: '12px 16px',
                  background: 'rgba(60, 60, 67, 0.6)',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.05)'
                }}>
                  {user?.email || 'Not set'}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#9CA3AF', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
                  Role
                </label>
                <div style={{
                  display: 'inline-block',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, rgba(240, 185, 11, 0.2) 0%, rgba(212, 160, 0, 0.2) 100%)',
                  border: '1px solid rgba(240, 185, 11, 0.3)',
                  color: '#F0B90B',
                  fontWeight: '700',
                  fontSize: '14px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  {user?.role}
                </div>
              </div>
            </div>
          </div>

          {/* Security Section */}
          <div style={{
            background: 'rgba(28, 28, 30, 0.8)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '24px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px'
              }}>
                🔐
              </div>
              <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#fff', margin: 0 }}>
                Security Settings
              </h2>
            </div>

            <div style={{ display: 'grid', gap: '24px' }}>
              {/* 2FA Settings */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#fff', marginBottom: '6px' }}>
                      Two-Factor Authentication
                    </h3>
                    <p style={{ fontSize: '13px', color: '#9CA3AF', margin: 0 }}>
                      Add an extra layer of security to your account
                    </p>
                  </div>
                  <div style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: '700',
                    background: twoFactorEnabled 
                      ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.2) 100%)'
                      : 'rgba(75, 85, 99, 0.3)',
                    border: twoFactorEnabled
                      ? '1px solid rgba(16, 185, 129, 0.4)'
                      : '1px solid rgba(75, 85, 99, 0.5)',
                    color: twoFactorEnabled ? '#10B981' : '#9CA3AF',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    {twoFactorEnabled ? (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <path d="M20 6L9 17l-5-5"/>
                        </svg>
                        Enabled
                      </>
                    ) : 'Disabled'}
                  </div>
                </div>

                {twoFactorEnabled ? (
                  <div style={{ display: 'grid', gap: '12px' }}>
                    <div style={{
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.2)',
                      borderRadius: '12px',
                      padding: '16px'
                    }}>
                      <p style={{ fontSize: '14px', color: '#E5E7EB', margin: 0, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '18px' }}>📱</span>
                        Authenticator app is configured
                      </p>
                      <p style={{ fontSize: '13px', color: '#9CA3AF', margin: 0 }}>
                        Recovery codes remaining: <span style={{ color: '#F0B90B', fontWeight: '700' }}>{recoveryCodesCount}</span>
                      </p>
                    </div>
                    <button
                      onClick={handleDisable2FA}
                      style={{
                        padding: '12px 20px',
                        borderRadius: '10px',
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#EF4444',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        width: 'fit-content'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)';
                        e.currentTarget.style.transform = 'translateY(-1px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
                        e.currentTarget.style.transform = 'translateY(0)';
                      }}
                    >
                      Disable 2FA
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowTwoFactorSetup(true)}
                    style={{
                      padding: '12px 24px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #F0B90B 0%, #D4A000 100%)',
                      border: 'none',
                      color: '#000',
                      fontSize: '14px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      boxShadow: '0 4px 15px rgba(240, 185, 11, 0.3)',
                      transition: 'all 0.2s',
                      width: 'fit-content'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(240, 185, 11, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 15px rgba(240, 185, 11, 0.3)';
                    }}
                  >
                    Enable Two-Factor Authentication
                  </button>
                )}
              </div>

              {/* Password Change */}
              <div style={{
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                paddingTop: '24px'
              }}>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#fff', marginBottom: '6px' }}>
                  Change Password
                </h3>
                <p style={{ fontSize: '13px', color: '#9CA3AF', marginBottom: '16px' }}>
                  Update your password to keep your account secure
                </p>
                <button 
                  onClick={() => setShowChangePassword(true)}
                  style={{
                    padding: '12px 24px',
                    borderRadius: '10px',
                    background: 'rgba(75, 85, 99, 0.3)',
                    border: '1px solid rgba(75, 85, 99, 0.5)',
                    color: '#E5E7EB',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    width: 'fit-content'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(75, 85, 99, 0.5)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(75, 85, 99, 0.3)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  Change Password
                </button>
              </div>
            </div>
          </div>

          {/* Referral Settings */}
          {referralStats && (
            <div style={{
              background: 'rgba(28, 28, 30, 0.8)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '20px',
              padding: '32px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #F0B90B 0%, #D4A000 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px'
                }}>
                  🎁
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#fff', margin: 0 }}>
                  Referral Settings
                </h2>
              </div>

              <div style={{ display: 'grid', gap: '24px' }}>
                {/* Invite Code */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#fff', marginBottom: '6px' }}>
                        Your Invite Code
                      </h3>
                      <p style={{ fontSize: '13px', color: '#9CA3AF', margin: 0 }}>
                        Share this code to invite new users
                      </p>
                    </div>
                  </div>

                  <div style={{
                    background: 'rgba(240, 185, 11, 0.1)',
                    border: '1px solid rgba(240, 185, 11, 0.2)',
                    borderRadius: '12px',
                    padding: '20px',
                    textAlign: 'center'
                  }}>
                    <p style={{ fontSize: '28px', fontWeight: '700', color: '#F0B90B', margin: 0, fontFamily: 'monospace', letterSpacing: '2px' }}>
                      {referralStats.invite_code}
                    </p>
                    {!referralStats.invite_code_customized && (
                      <button
                        onClick={() => setShowCustomizeCodeModal(true)}
                        style={{
                          marginTop: '12px',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          background: 'rgba(59, 130, 246, 0.2)',
                          border: '1px solid rgba(59, 130, 246, 0.4)',
                          color: '#60A5FA',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(59, 130, 246, 0.3)';
                          e.currentTarget.style.transform = 'translateY(-1px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        ✨ Customize Code
                      </button>
                    )}
                  </div>
                </div>

                {/* Referral Link */}
                <div style={{
                  borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                  paddingTop: '24px'
                }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#fff', marginBottom: '6px' }}>
                    Referral Link
                  </h3>
                  <p style={{ fontSize: '13px', color: '#9CA3AF', marginBottom: '16px' }}>
                    Copy and share this link to invite new users
                  </p>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      value={referralStats.referral_link}
                      readOnly
                      style={{
                        flex: 1,
                        minWidth: '200px',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        background: 'rgba(75, 85, 99, 0.2)',
                        border: '1px solid rgba(75, 85, 99, 0.3)',
                        color: '#E5E7EB',
                        fontSize: '13px',
                        fontFamily: 'monospace'
                      }}
                    />
                    <button
                      onClick={() => copyToClipboard(referralStats.referral_link)}
                      style={{
                        padding: '12px 24px',
                        borderRadius: '10px',
                        background: copied ? 'rgba(16, 185, 129, 0.2)' : 'linear-gradient(135deg, #F0B90B 0%, #D4A000 100%)',
                        border: 'none',
                        color: copied ? '#10B981' : '#000',
                        fontSize: '14px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {copied ? '✅ Copied!' : '📋 Copy Link'}
                    </button>
                  </div>
                </div>

                {/* Referral Stats */}
                <div style={{
                  borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                  paddingTop: '24px'
                }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#fff', marginBottom: '16px' }}>
                    Your Referrals
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
                    <div style={{
                      background: 'rgba(34, 197, 94, 0.1)',
                      border: '1px solid rgba(34, 197, 94, 0.2)',
                      borderRadius: '12px',
                      padding: '16px',
                      textAlign: 'center'
                    }}>
                      <p style={{ fontSize: '13px', color: '#9CA3AF', margin: 0, marginBottom: '8px' }}>Total</p>
                      <p style={{ fontSize: '24px', fontWeight: '700', color: '#22C55E', margin: 0 }}>
                        {referralStats.total_referrals}
                      </p>
                    </div>
                    <div style={{
                      background: 'rgba(59, 130, 246, 0.1)',
                      border: '1px solid rgba(59, 130, 246, 0.2)',
                      borderRadius: '12px',
                      padding: '16px',
                      textAlign: 'center'
                    }}>
                      <p style={{ fontSize: '13px', color: '#9CA3AF', margin: 0, marginBottom: '8px' }}>Active</p>
                      <p style={{ fontSize: '24px', fontWeight: '700', color: '#3B82F6', margin: 0 }}>
                        {referralStats.active_referrals}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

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
    </>
  );
}
