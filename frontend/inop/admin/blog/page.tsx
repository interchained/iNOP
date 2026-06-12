'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  author_name: string;
  author_role: string;
  author_avatar_color: string;
  content: string;
  category: string;
  tags: string;
  likes_count: number;
  views_count: number;
  created_at: string;
  is_published: boolean;
  featured: boolean;
  meta_description: string;
  meta_keywords: string;
}

export default function AdminBlogPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [aiGenerating, setAiGenerating] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    slug: '',
    title: '',
    subtitle: '',
    author_name: 'Interchained Team',
    author_role: 'Platform Developers',
    author_avatar_color: 'from-yellow-500 to-amber-600',
    content: '',
    category: 'Platform Updates',
    tags: '',
    is_published: true,
    featured: false,
    meta_description: '',
    meta_keywords: ''
  });

  // AI Generation state
  const [aiContext, setAiContext] = useState('');
  const [aiCategory, setAiCategory] = useState('Platform Updates');
  const [aiAuthorName, setAiAuthorName] = useState('Interchained Team');
  const [aiAuthorRole, setAiAuthorRole] = useState('Platform Developers');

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
      const response = await apiRequest('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      // Check if user is admin
      if (response.role !== 'super_admin' && response.role !== 'moderator') {
        alert('Access denied. Admin only.');
        router.push('/dashboard');
        return;
      }

      // Token valid, load data
      fetchPosts();
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/auth/login');
    }
  };

  const fetchPosts = async () => {
    try {
      const token = localStorage.getItem('token');
      const data = await apiRequest('/api/blog/admin/posts', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setPosts(data);
    } catch (error) {
      console.error('Failed to fetch blog posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      if (editingPost) {
        // Update existing post
        await apiRequest(`/api/blog/admin/posts/${editingPost.id}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        });
      } else {
        // Create new post
        await apiRequest('/api/blog/admin/posts', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        });
      }

      setShowForm(false);
      setEditingPost(null);
      resetForm();
      fetchPosts();
    } catch (error) {
      console.error('Failed to save blog post:', error);
      alert('Failed to save blog post');
    }
  };

  const handleAIGenerate = async () => {
    if (!aiContext.trim()) {
      alert('Please provide context for AI generation');
      return;
    }

    setAiGenerating(true);
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const result = await apiRequest('/api/blog/admin/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          context: aiContext,
          category: aiCategory,
          author_name: aiAuthorName,
          author_role: aiAuthorRole
        })
      });

      if (result.success && result.generated) {
        // Populate form with AI-generated content
        setFormData({
          ...result.generated,
          author_avatar_color: 'from-yellow-500 to-amber-600'
        });
        setShowAIPanel(false);
        setShowForm(true);
        setAiContext('');
        alert('✅ AI generated blog post! Review and publish below.');
      }
    } catch (error: any) {
      console.error('AI generation failed:', error);
      alert(`AI generation failed: ${error.message || 'Unknown error'}`);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this blog post?')) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      await apiRequest(`/api/blog/admin/posts/${postId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchPosts();
    } catch (error) {
      console.error('Failed to delete blog post:', error);
      alert('Failed to delete blog post');
    }
  };

  const handleEdit = (post: BlogPost) => {
    setEditingPost(post);
    setFormData({
      slug: post.slug,
      title: post.title,
      subtitle: post.subtitle || '',
      author_name: post.author_name,
      author_role: post.author_role,
      author_avatar_color: post.author_avatar_color,
      content: post.content,
      category: post.category,
      tags: post.tags,
      is_published: post.is_published,
      featured: post.featured,
      meta_description: post.meta_description,
      meta_keywords: post.meta_keywords
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      slug: '',
      title: '',
      subtitle: '',
      author_name: 'Interchained Team',
      author_role: 'Platform Developers',
      author_avatar_color: 'from-yellow-500 to-amber-600',
      content: '',
      category: 'Platform Updates',
      tags: '',
      is_published: true,
      featured: false,
      meta_description: '',
      meta_keywords: ''
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="px-6 py-3 rounded-lg font-semibold text-white shadow-md transition-all hover:scale-105 active:scale-95"
              style={{
                backgroundImage: 'linear-gradient(135deg, #f59e0b, #d97706)',
                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)'
              }}
            >
              ← Back to Dashboard
            </button>
            <h1 className="text-3xl font-bold text-white">📝 Blog Management</h1>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => {
                setShowAIPanel(true);
                setShowForm(false);
              }}
              className="px-8 py-4 rounded-xl font-bold text-lg text-white shadow-lg transition-all hover:scale-105 active:scale-95"
              style={{
                backgroundImage: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                boxShadow: '0 6px 24px rgba(139, 92, 246, 0.3), 0 0 20px rgba(236, 72, 153, 0.2)'
              }}
            >
              🤖 AI Generate
            </button>
            <button
              onClick={() => {
                setEditingPost(null);
                resetForm();
                setShowForm(true);
                setShowAIPanel(false);
              }}
              className="px-8 py-4 rounded-xl font-bold text-lg text-white shadow-lg transition-all hover:scale-105 active:scale-95"
              style={{
                backgroundImage: 'linear-gradient(135deg, #f59e0b, #d97706)',
                boxShadow: '0 6px 24px rgba(245, 158, 11, 0.4), 0 0 20px rgba(217, 119, 6, 0.2)'
              }}
            >
              ✍️ Create Post
            </button>
          </div>
        </div>

        {/* AI Generation Panel */}
        {showAIPanel && (
          <div className="bg-slate-800 border border-purple-500 rounded-xl p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                🤖 AI Blog Post Generator
              </h2>
              <button
                onClick={() => setShowAIPanel(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <p className="text-slate-300 mb-6">
              Describe what you want to write about, and our AI will generate a complete, SEO-optimized blog post with all target keywords naturally incorporated.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-white font-medium mb-2">What should the blog post be about?</label>
                <textarea
                  value={aiContext}
                  onChange={(e) => setAiContext(e.target.value)}
                  placeholder="Example: Write about how new users can get started with INOP and earn passive income by running nodes"
                  className="w-full h-32 px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-purple-500"
                  style={{ color: '#000000' }}
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-white font-medium mb-2">Category</label>
                  <select
                    value={aiCategory}
                    onChange={(e) => setAiCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-purple-500"
                    style={{ color: '#000000' }}
                  >
                    <option>Platform Updates</option>
                    <option>Technical Guide</option>
                    <option>ITC Ecosystem</option>
                    <option>Getting Started</option>
                  </select>
                </div>
                <div>
                  <label className="block text-white font-medium mb-2">Author Name</label>
                  <input
                    type="text"
                    value={aiAuthorName}
                    onChange={(e) => setAiAuthorName(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-purple-500"
                    style={{ color: '#000000' }}
                  />
                </div>
                <div>
                  <label className="block text-white font-medium mb-2">Author Role</label>
                  <input
                    type="text"
                    value={aiAuthorRole}
                    onChange={(e) => setAiAuthorRole(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-purple-500"
                    style={{ color: '#000000' }}
                  />
                </div>
              </div>

              <button
                onClick={handleAIGenerate}
                disabled={aiGenerating || !aiContext.trim()}
                className="w-full px-8 py-5 rounded-xl font-bold text-lg text-white shadow-lg transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                style={{
                  backgroundImage: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                  boxShadow: '0 6px 24px rgba(139, 92, 246, 0.3), 0 0 20px rgba(236, 72, 153, 0.2)'
                }}
              >
                {aiGenerating ? '🤖 Generating... (may take 10-30 seconds)' : '✨ Generate Blog Post with AI'}
              </button>
            </div>
          </div>
        )}

        {/* Create/Edit Form */}
        {showForm && (
          <div className="bg-slate-800 border border-yellow-500 rounded-xl p-6 mb-8">
            <h2 className="text-2xl font-bold text-white mb-6">
              {editingPost ? '✏️ Edit Blog Post' : '✍️ Create New Blog Post'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white font-medium mb-2">Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Enter blog post title..."
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-yellow-500"
                    style={{ color: '#000000' }}
                  />
                </div>
                <div>
                  <label className="block text-white font-medium mb-2">Slug *</label>
                  <input
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    placeholder="url-friendly-slug"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-yellow-500"
                    style={{ color: '#000000' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-white font-medium mb-2">Subtitle</label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  placeholder="Engaging subtitle..."
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-yellow-500"
                  style={{ color: '#000000' }}
                />
              </div>

              <div>
                <label className="block text-white font-medium mb-2">Content (Markdown) *</label>
                <div className="grid md:grid-cols-2 gap-4">
                  <textarea
                    required
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="# Your markdown content here..."
                    className="w-full h-96 px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 font-mono text-sm focus:outline-none focus:border-yellow-500"
                    style={{ color: '#000000' }}
                  />
                  <div className="h-96 overflow-y-auto px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg prose prose-invert prose-sm">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{formData.content}</ReactMarkdown>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white font-medium mb-2">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-yellow-500"
                    style={{ color: '#000000' }}
                  >
                    <option>Platform Updates</option>
                    <option>Technical Guide</option>
                    <option>ITC Ecosystem</option>
                    <option>Getting Started</option>
                  </select>
                </div>
                <div>
                  <label className="block text-white font-medium mb-2">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    placeholder="blockchain, defi, nodes"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-yellow-500"
                    style={{ color: '#000000' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-white font-medium mb-2">Meta Description (SEO) *</label>
                <textarea
                  required
                  value={formData.meta_description}
                  onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                  placeholder="Compelling 150-160 character description for search engines..."
                  className="w-full h-20 px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-yellow-500"
                  style={{ color: '#000000' }}
                  maxLength={160}
                />
                <p className="text-slate-400 text-sm mt-1">{formData.meta_description.length}/160 characters</p>
              </div>

              <div>
                <label className="block text-white font-medium mb-2">Meta Keywords (SEO)</label>
                <input
                  type="text"
                  value={formData.meta_keywords}
                  onChange={(e) => setFormData({ ...formData, meta_keywords: e.target.value })}
                  placeholder="decentralized finance platform, blockchain infrastructure rewards"
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:border-yellow-500"
                  style={{ color: '#000000' }}
                />
              </div>

              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_published}
                    onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                    className="w-5 h-5"
                  />
                  Published
                </label>
                <label className="flex items-center gap-2 text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="w-5 h-5"
                  />
                  Featured
                </label>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 px-8 py-4 rounded-xl font-bold text-lg text-white shadow-lg transition-all hover:scale-105 active:scale-95"
                  style={{
                    backgroundImage: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    boxShadow: '0 6px 24px rgba(245, 158, 11, 0.4)'
                  }}
                >
                  {editingPost ? '💾 Update Post' : '🚀 Create Post'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingPost(null);
                    resetForm();
                  }}
                  className="px-8 py-4 rounded-xl font-bold text-lg text-white shadow-lg transition-all hover:scale-105 active:scale-95"
                  style={{
                    background: 'linear-gradient(135deg, #64748b, #475569)',
                    boxShadow: '0 4px 12px rgba(100, 116, 139, 0.3)'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Blog Posts List */}
        <div className="bg-slate-800 rounded-xl p-6">
          <h2 className="text-2xl font-bold text-white mb-6">All Blog Posts ({posts.length})</h2>
          
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400"></div>
            </div>
          ) : posts.length === 0 ? (
            <p className="text-slate-400 text-center py-12">No blog posts yet. Create one!</p>
          ) : (
            <div className="space-y-4">
              {posts.map(post => (
                <div key={post.id} className="bg-slate-900 border border-slate-700 rounded-lg p-6 hover:border-yellow-500 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-1 bg-yellow-500/10 text-yellow-400 text-xs rounded border border-yellow-500/20">
                          {post.category}
                        </span>
                        {post.featured && (
                          <span className="text-yellow-400 text-sm">⭐ Featured</span>
                        )}
                        {!post.is_published && (
                          <span className="px-2 py-1 bg-slate-700 text-slate-400 text-xs rounded">
                            Draft
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2">{post.title}</h3>
                      <p className="text-slate-400 text-sm mb-4">{post.subtitle}</p>
                      <div className="flex items-center gap-4 text-sm text-slate-500">
                        <span>👁️ {post.views_count} views</span>
                        <span>❤️ {post.likes_count} likes</span>
                        <span>{new Date(post.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => window.open(`/blog/${post.slug}`, '_blank')}
                        className="px-5 py-2.5 rounded-lg font-semibold text-white shadow-md transition-all hover:scale-105 active:scale-95"
                        style={{
                          backgroundImage: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                          boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                        }}
                      >
                        👁️ View
                      </button>
                      <button
                        onClick={() => handleEdit(post)}
                        className="px-5 py-2.5 rounded-lg font-semibold text-white shadow-md transition-all hover:scale-105 active:scale-95"
                        style={{
                          backgroundImage: 'linear-gradient(135deg, #f59e0b, #d97706)',
                          boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)'
                        }}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => handleDelete(post.id)}
                        className="px-5 py-2.5 rounded-lg font-semibold text-white shadow-md transition-all hover:scale-105 active:scale-95"
                        style={{
                          backgroundImage: 'linear-gradient(135deg, #ef4444, #dc2626)',
                          boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)'
                        }}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
