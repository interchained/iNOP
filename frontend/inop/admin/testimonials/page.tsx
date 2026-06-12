'use client';

import { apiUrl } from '../../../../lib/api';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import AnimatedCard from '../../../components/AnimatedCard';
import AnimatedBackground from '../../../components/AnimatedBackground';
import LoadingScreen from '../../../components/LoadingScreen';
import Footer from '../../../components/Footer';

interface Testimonial {
  id: string;
  author_name: string;
  author_handle: string;
  author_avatar_color: string;
  profile_photo?: string;
  content: string;
  created_at: string;
  is_active: boolean;
  order: number;
}

export default function AdminTestimonialsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
  const [formData, setFormData] = useState({
    author_name: '',
    author_handle: '',
    author_avatar_color: 'from-yellow-500 to-yellow-600',
    profile_photo: '',
    content: '',
    order: 0
  });
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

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

      // Check if user is admin
      if (response.data.role !== 'super_admin' && response.data.role !== 'moderator') {
        alert('Access denied. Admin only.');
        router.push('/dashboard');
        return;
      }

      setUser(response.data);
      loadTestimonials(token);
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/auth/login');
    }
  };

  const loadTestimonials = async (token: string) => {
    try {
      const res = await axios.get(apiUrl('/api/admin/testimonials'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTestimonials(res.data || []);
    } catch (err) {
      console.error('Failed to load testimonials', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    try {
      if (editingTestimonial) {
        await axios.put(
          apiUrl('/api/admin/testimonials/${editingTestimonial.id}'),
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert('✅ Testimonial updated successfully!');
      } else {
        await axios.post(
          apiUrl('/api/admin/testimonials'),
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert('✅ Testimonial created successfully!');
      }
      
      setShowModal(false);
      setEditingTestimonial(null);
      resetForm();
      loadTestimonials(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to save testimonial');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this testimonial?')) return;
    
    const token = localStorage.getItem('token');
    try {
      await axios.delete(apiUrl('/api/admin/testimonials/${id}'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('✅ Testimonial deleted successfully!');
      loadTestimonials(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete testimonial');
    }
  };

  const handleToggleActive = async (testimonial: Testimonial) => {
    const token = localStorage.getItem('token');
    try {
      await axios.put(
        apiUrl('/api/admin/testimonials/${testimonial.id}'),
        { is_active: !testimonial.is_active },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      loadTestimonials(token);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update testimonial');
    }
  };

  const openEditModal = (testimonial: Testimonial) => {
    setEditingTestimonial(testimonial);
    setFormData({
      author_name: testimonial.author_name,
      author_handle: testimonial.author_handle,
      author_avatar_color: testimonial.author_avatar_color,
      profile_photo: testimonial.profile_photo || '',
      content: testimonial.content,
      order: testimonial.order
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      author_name: '',
      author_handle: '',
      author_avatar_color: 'from-yellow-500 to-yellow-600',
      profile_photo: '',
      content: '',
      order: 0
    });
  };

  const openCreateModal = () => {
    setEditingTestimonial(null);
    resetForm();
    setShowModal(true);
  };

  if (loading) return <LoadingScreen onDismiss={() => setLoading(false)} />;

  return (
    <div className="min-h-screen bg-black text-white relative">
      <AnimatedBackground />

      <div className="container mx-auto px-4 py-8 relative z-10">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
              Testimonials Management
            </h1>
            <p className="text-gray-400">Manage social proof testimonials for the landing page</p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-6 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
          >
            ← Back to Dashboard
          </button>
        </div>

        <AnimatedCard delay={0.1}>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">All Testimonials ({testimonials.length})</h2>
            <button
              onClick={openCreateModal}
              className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 rounded-lg font-semibold transition-all shadow-lg shadow-yellow-500/20"
            >
              + Add Testimonial
            </button>
          </div>

          <div className="space-y-4">
            {testimonials.length === 0 ? (
              <p className="text-center text-gray-400 py-8">No testimonials yet. Create one to get started!</p>
            ) : (
              testimonials.map((testimonial) => (
                <div
                  key={testimonial.id}
                  className="border border-gray-800 rounded-lg p-6 hover:border-yellow-500/30 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${testimonial.author_avatar_color} flex items-center justify-center text-xl font-bold`}>
                        {testimonial.author_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold">{testimonial.author_name}</h3>
                          <span className="text-gray-500">@{testimonial.author_handle}</span>
                          <span className={`text-xs px-2 py-1 rounded ${testimonial.is_active ? 'bg-green-500/20 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
                            {testimonial.is_active ? 'Active' : 'Inactive'}
                          </span>
                          <span className="text-xs px-2 py-1 rounded bg-blue-500/20 text-blue-400">
                            Order: {testimonial.order}
                          </span>
                        </div>
                        <p className="text-gray-300 mb-2">{testimonial.content}</p>
                        {testimonial.profile_photo && (
                          <p className="text-xs text-gray-500">Profile Photo: {testimonial.profile_photo}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleToggleActive(testimonial)}
                        className="px-3 py-1 bg-gray-800 hover:bg-gray-700 rounded text-sm transition-colors"
                      >
                        {testimonial.is_active ? 'Hide' : 'Show'}
                      </button>
                      <button
                        onClick={() => openEditModal(testimonial)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(testimonial.id)}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 rounded text-sm transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </AnimatedCard>

        {showModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-900 rounded-lg p-6 max-w-2xl w-full border border-gray-800">
              <h2 className="text-2xl font-bold mb-4">
                {editingTestimonial ? 'Edit Testimonial' : 'Create Testimonial'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Author Name</label>
                  <input
                    type="text"
                    value={formData.author_name}
                    onChange={(e) => setFormData({ ...formData, author_name: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:border-yellow-500 focus:outline-none text-white"
                    placeholder="John Doe"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Author Handle (without @)</label>
                  <input
                    type="text"
                    value={formData.author_handle}
                    onChange={(e) => setFormData({ ...formData, author_handle: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:border-yellow-500 focus:outline-none text-white"
                    placeholder="johndoe"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Avatar Color (Tailwind gradient)</label>
                  <select
                    value={formData.author_avatar_color}
                    onChange={(e) => setFormData({ ...formData, author_avatar_color: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:border-yellow-500 focus:outline-none text-white"
                  >
                    <option value="from-yellow-500 to-yellow-600">Yellow</option>
                    <option value="from-blue-500 to-blue-600">Blue</option>
                    <option value="from-green-500 to-green-600">Green</option>
                    <option value="from-purple-500 to-purple-600">Purple</option>
                    <option value="from-red-500 to-red-600">Red</option>
                    <option value="from-pink-500 to-pink-600">Pink</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Profile Photo URL (optional)</label>
                  <input
                    type="text"
                    value={formData.profile_photo}
                    onChange={(e) => setFormData({ ...formData, profile_photo: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:border-yellow-500 focus:outline-none text-white"
                    placeholder="https://example.com/photo.jpg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Testimonial Content</label>
                  <textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:border-yellow-500 focus:outline-none text-white"
                    rows={4}
                    placeholder="Share your experience..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Display Order (lower numbers first)</label>
                  <input
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:border-yellow-500 focus:outline-none text-white"
                    min="0"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 rounded-lg font-semibold transition-all"
                  >
                    {editingTestimonial ? 'Update' : 'Create'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingTestimonial(null);
                      resetForm();
                    }}
                    className="px-6 py-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
