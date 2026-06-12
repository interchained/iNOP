'use client';

import { getApiUrl } from '@/lib/api';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';



export default function SupportPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    priority: 'medium' as 'low' | 'medium' | 'high'
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketId, setTicketId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${getApiUrl()}/api/support/public/tickets`, formData);
      setTicketId(response.data.ticket_id);
      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting ticket:', error);
      alert('Failed to submit support ticket. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div style={{ minHeight: '100vh', background: 'white', padding: '1rem' }}>
        <div style={{ maxWidth: '42rem', margin: '0 auto', paddingTop: '5rem' }}>
          <div style={{ background: 'white', borderRadius: '1.5rem', border: '2px solid rgba(250, 204, 21, 0.3)', boxShadow: '0 10px 40px rgba(0,0,0,0.1)', padding: '3rem', textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>🎉</div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '1rem', background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              We Got Your Message!
            </h1>
            <p style={{ color: 'rgba(0,0,0,0.7)', fontSize: '1.125rem', marginBottom: '1.5rem' }}>
              Thanks for reaching out! We've received your support request.
            </p>
            
            <div style={{ background: 'rgba(250,204,21,0.1)', border: '1px solid rgba(250,204,21,0.3)', borderRadius: '1rem', padding: '1.5rem', marginBottom: '2rem' }}>
              <p style={{ color: 'rgba(0,0,0,0.5)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Ticket ID</p>
              <p style={{ color: '#D97706', fontSize: '1.25rem', fontWeight: '700', fontFamily: 'monospace' }}>{ticketId}</p>
            </div>

            <div style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '1rem', padding: '1.5rem', marginBottom: '2rem', textAlign: 'left' }}>
              <h3 style={{ color: 'black', fontWeight: '700', fontSize: '1.125rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.5rem' }}>⏱️</span>
                What Happens Next?
              </h3>
              <ul style={{ color: 'rgba(0,0,0,0.8)', listStyle: 'none', padding: 0, fontSize: '0.875rem' }}>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span>📋</span>
                  <span>Our amazing support team will review your ticket</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span>📧</span>
                  <span>You'll receive a personalized response via email</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span>⚡</span>
                  <span>We typically respond within 24-48 hours</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <span>💬</span>
                  <span>All replies will appear in this email thread</span>
                </li>
              </ul>
            </div>

            <button
              onClick={() => router.push('/')}
              style={{ padding: '1rem 2rem', borderRadius: '0.75rem', fontWeight: '700', color: '#0f172a', background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)', border: 'none', cursor: 'pointer', transition: 'transform 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'white', padding: '1rem' }}>
      <div style={{ maxWidth: '48rem', margin: '0 auto', paddingTop: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💬</div>
          <h1 style={{ fontSize: '3rem', fontWeight: '800', marginBottom: '0.75rem', background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Get Support
          </h1>
          <p style={{ color: 'rgba(0,0,0,0.7)', fontSize: '1.125rem' }}>
            We're here to help! Send us a message and we'll get back to you soon.
          </p>
        </div>

        <div style={{ background: 'white', borderRadius: '1.5rem', border: '2px solid rgba(250,204,21,0.3)', boxShadow: '0 10px 40px rgba(0,0,0,0.1)', padding: '2.5rem' }}>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', color: 'black', fontWeight: '600', marginBottom: '0.5rem' }}>Your Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                style={{ width: '100%', padding: '0.75rem 1rem', background: 'white', border: '1px solid rgba(0,0,0,0.2)', borderRadius: '0.75rem', color: 'black', fontSize: '1rem' }}
                placeholder="John Doe"
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', color: 'black', fontWeight: '600', marginBottom: '0.5rem' }}>Email Address *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                style={{ width: '100%', padding: '0.75rem 1rem', background: 'white', border: '1px solid rgba(0,0,0,0.2)', borderRadius: '0.75rem', color: 'black', fontSize: '1rem' }}
                placeholder="john@example.com"
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', color: 'black', fontWeight: '600', marginBottom: '0.5rem' }}>Subject *</label>
              <input
                type="text"
                required
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                style={{ width: '100%', padding: '0.75rem 1rem', background: 'white', border: '1px solid rgba(0,0,0,0.2)', borderRadius: '0.75rem', color: 'black', fontSize: '1rem' }}
                placeholder="Brief description of your issue"
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', color: 'black', fontWeight: '600', marginBottom: '0.5rem' }}>Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'low' | 'medium' | 'high' })}
                style={{ width: '100%', padding: '0.75rem 1rem', background: 'white', border: '1px solid rgba(0,0,0,0.2)', borderRadius: '0.75rem', color: 'black', fontSize: '1rem' }}
              >
                <option value="low" style={{ color: 'black' }}>Low - General Question</option>
                <option value="medium" style={{ color: 'black' }}>Medium - Need Help</option>
                <option value="high" style={{ color: 'black' }}>High - Urgent Issue</option>
              </select>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', color: 'black', fontWeight: '600', marginBottom: '0.5rem' }}>Message *</label>
              <textarea
                required
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                rows={6}
                style={{ width: '100%', padding: '0.75rem 1rem', background: 'white', border: '1px solid rgba(0,0,0,0.2)', borderRadius: '0.75rem', color: 'black', fontSize: '1rem', resize: 'vertical' }}
                placeholder="Please describe your issue or question in detail..."
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                type="submit"
                disabled={loading}
                style={{ flex: 1, padding: '1rem 1.5rem', borderRadius: '0.75rem', fontWeight: '700', color: '#0f172a', background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1, transition: 'transform 0.2s' }}
                onMouseEnter={(e) => !loading && (e.currentTarget.style.transform = 'scale(1.05)')}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                {loading ? 'Sending...' : 'Send Message 🚀'}
              </button>
              <button
                type="button"
                onClick={() => router.push('/')}
                style={{ padding: '1rem 1.5rem', borderRadius: '0.75rem', fontWeight: '700', color: 'white', background: 'rgba(51,65,85,0.8)', border: 'none', cursor: 'pointer', transition: 'background 0.2s' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(51,65,85,1)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(51,65,85,0.8)'}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        <div style={{ marginTop: '2rem', textAlign: 'center', color: 'rgba(0,0,0,0.5)', fontSize: '0.875rem' }}>
          <p>💡 You'll receive a confirmation email with your ticket ID</p>
        </div>
      </div>
    </div>
  );
}
