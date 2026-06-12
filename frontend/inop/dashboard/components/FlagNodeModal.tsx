'use client';

import { useState } from 'react';

interface FlagNodeModalProps {
  isOpen: boolean;
  nodeName: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export default function FlagNodeModal({ isOpen, nodeName, onClose, onConfirm }: FlagNodeModalProps) {
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim()) {
      onConfirm(reason);
      setReason('');
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black bg-opacity-75 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-gray-900 to-black border border-red-500/30 rounded-xl p-6 max-w-md w-full shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-3xl">🚫</span>
          <h3 className="text-xl font-bold text-red-500">Flag Node</h3>
        </div>
        
        <p className="text-gray-300 mb-4">
          You are about to flag <span className="text-yellow-500 font-bold">{nodeName}</span> and exclude it from payouts.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-400 text-sm mb-2">
              Reason for flagging (required)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-gray-300 focus:outline-none focus:border-red-500 transition-colors resize-none"
              rows={3}
              placeholder="Enter reason for flagging this node..."
              autoFocus
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!reason.trim()}
              className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Flag Node
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
