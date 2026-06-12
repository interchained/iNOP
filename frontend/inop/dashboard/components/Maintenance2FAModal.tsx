'use client';

import { useState } from 'react';

interface Maintenance2FAModalProps {
  currentMode: boolean;
  currentMessage: string;
  currentEstimatedEnd: string;
  onVerify: (code: string, message: string, estimatedEnd: string) => Promise<void>;
  onCancel: () => void;
}

export default function Maintenance2FAModal({ 
  currentMode, 
  currentMessage, 
  currentEstimatedEnd,
  onVerify, 
  onCancel 
}: Maintenance2FAModalProps) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState(currentMessage);
  const [estimatedEnd, setEstimatedEnd] = useState(currentEstimatedEnd);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleKeypadClick = (digit: string) => {
    if (code.length < 6) {
      const newCode = code + digit;
      setCode(newCode);
      setError('');
      
      if (newCode.length === 6) {
        setTimeout(() => verifyCode(newCode), 300);
      }
    }
  };

  const verifyCode = async (fullCode: string) => {
    setLoading(true);
    setError('');

    try {
      await onVerify(fullCode, message, estimatedEnd);
    } catch (err: any) {
      setError(err.message || 'Verification failed');
      setLoading(false);
      setCode('');
    }
  };

  const handleDelete = () => {
    setCode(code.slice(0, -1));
    setError('');
  };

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div 
        className="modal-content max-w-lg w-full mx-4"
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: '#1c1c1e', borderRadius: '20px' }}
      >
        <div className="flex justify-between items-center mb-3 md:mb-6 px-4 md:px-6 pt-4 md:pt-6">
          <h2 className="text-lg md:text-2xl font-bold text-white">
            🔧 {currentMode ? 'Disable' : 'Enable'} Maintenance Mode
          </h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-white text-2xl w-10 h-10 flex items-center justify-center rounded-full bg-white bg-opacity-20"
          >
            ×
          </button>
        </div>

        <div className="px-4 md:px-6 pb-4 md:pb-8">
          {/* Fields side-by-side on all screen sizes */}
          <div className="flex flex-row gap-3 md:gap-4 mb-3 md:mb-6">
            <div className="flex-1">
              <label className="block text-gray-300 text-sm font-semibold mb-2">
                Maintenance Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="We're in maintenance thanks for your patience"
                disabled={loading}
                className="w-full px-3 md:px-4 py-2 md:py-3 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:border-yellow-500 transition-colors resize-none"
                rows={2}
              />
            </div>

            <div className="flex-1">
              <label className="block text-gray-300 text-sm font-semibold mb-2">
                Duration (minutes)
              </label>
              <input
                type="number"
                value={estimatedEnd}
                onChange={(e) => setEstimatedEnd(e.target.value)}
                placeholder="30"
                min="1"
                disabled={loading}
                className="w-full px-3 md:px-4 py-2 md:py-3 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:border-yellow-500 transition-colors"
              />
            </div>
          </div>

          <div className="text-center mb-3 md:mb-6">
            <p className="text-gray-400 text-xs md:text-sm">
              Enter your 6-digit authenticator code to {currentMode ? 'disable' : 'enable'} maintenance mode
            </p>
          </div>

          {/* PIN Display */}
          <div className="flex justify-center gap-2 md:gap-3 mb-4 md:mb-8">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: code[index] ? '#F0B90B' : 'rgba(255, 255, 255, 0.2)',
                  boxShadow: code[index] ? '0 0 10px rgba(240, 185, 11, 0.6)' : 'none',
                  transition: 'all 0.2s'
                }}
              />
            ))}
          </div>

          {/* Hidden input for keyboard entry */}
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={code}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9]/g, '');
              if (value.length <= 6) {
                setCode(value);
                setError('');
                
                if (value.length === 6) {
                  setTimeout(() => verifyCode(value), 300);
                }
              }
            }}
            style={{ opacity: 0, position: 'absolute', pointerEvents: 'none' }}
            autoFocus
            maxLength={6}
          />

          {/* Circular Keypad */}
          <div style={{ maxWidth: '280px', margin: '0 auto' }} className="keypad-container">
            {/* Rows 1-3 */}
            {[[1, 2, 3], [4, 5, 6], [7, 8, 9]].map((row, rowIndex) => (
              <div key={rowIndex} style={{ display: 'flex', justifyContent: 'space-between' }} className="mb-3 md:mb-5">
                {row.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleKeypadClick(num.toString())}
                    disabled={loading}
                    className="keypad-button"
                    style={{
                      borderRadius: '50%',
                      background: 'rgba(60, 60, 67, 0.9)',
                      border: 'none',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                      fontWeight: '300',
                      color: '#fff',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      opacity: loading ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                    }}
                    onMouseDown={(e) => {
                      e.currentTarget.style.transform = 'scale(0.95)';
                    }}
                    onMouseUp={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    {num}
                  </button>
                ))}
              </div>
            ))}

            {/* Row 4: empty 0 delete */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="keypad-spacer"></div>
              
              <button
                type="button"
                onClick={() => handleKeypadClick('0')}
                disabled={loading}
                className="keypad-button"
                style={{
                  borderRadius: '50%',
                  background: 'rgba(60, 60, 67, 0.9)',
                  border: 'none',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                  fontWeight: '300',
                  color: '#fff',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  opacity: loading ? 0.5 : 1
                }}
                onMouseEnter={(e) => {
                  if (!loading) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                }}
                onMouseDown={(e) => {
                  e.currentTarget.style.transform = 'scale(0.95)';
                }}
                onMouseUp={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                0
              </button>
              
              <button
                type="button"
                onClick={handleDelete}
                disabled={loading || code.length === 0}
                className="keypad-button"
                style={{
                  borderRadius: '50%',
                  background: 'rgba(60, 60, 67, 0.9)',
                  border: 'none',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  opacity: (loading || code.length === 0) ? 0.3 : 1
                }}
                onMouseEnter={(e) => {
                  if (!loading && code.length > 0) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                }}
                onMouseDown={(e) => {
                  if (!loading && code.length > 0) e.currentTarget.style.transform = 'scale(0.95)';
                }}
                onMouseUp={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                <svg style={{ width: '28px', height: '28px', color: '#fff' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
                </svg>
              </button>
            </div>
          </div>

          <style jsx>{`
            .keypad-button {
              width: 65px;
              height: 65px;
              font-size: 24px;
            }
            
            .keypad-spacer {
              width: 65px;
            }
            
            @media (min-width: 768px) {
              .keypad-button {
                width: 75px;
                height: 75px;
                font-size: 28px;
              }
              
              .keypad-spacer {
                width: 75px;
              }
            }
            
            .keypad-button svg {
              width: 22px !important;
              height: 22px !important;
            }
            
            @media (min-width: 768px) {
              .keypad-button svg {
                width: 28px !important;
                height: 28px !important;
              }
            }
          `}</style>

          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.2)',
              border: '1px solid rgba(239, 68, 68, 0.5)',
              borderRadius: '12px',
              padding: '12px',
              marginTop: '24px'
            }}>
              <p style={{ color: '#f87171', fontSize: '14px', textAlign: 'center', margin: 0 }}>{error}</p>
            </div>
          )}

          {loading && (
            <div style={{ textAlign: 'center', marginTop: '24px' }}>
              <div style={{
                display: 'inline-block',
                width: '32px',
                height: '32px',
                border: '2px solid rgba(240, 185, 11, 0.3)',
                borderTopColor: '#F0B90B',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
              <p style={{ color: '#9ca3af', fontSize: '14px', marginTop: '8px' }}>Verifying...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
