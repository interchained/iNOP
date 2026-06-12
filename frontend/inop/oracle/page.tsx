'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Sparkles, Zap, Brain, Loader2, Star, TrendingUp, Shield, Gift, Users, Activity, Settings, ChevronRight, Trash2 } from 'lucide-react';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import MobileBottomNav from '../../components/MobileBottomNav';
import Footer from '../../components/Footer';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Link from 'next/link';

// Using canvas-based 3D orb matching INOP design patterns
const OracleOrb3D = dynamic(() => import('../../components/OracleOrb3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <Loader2 className="w-12 h-12 animate-spin text-yellow-400" />
    </div>
  )
});

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Suggestion {
  id: string;
  title: string;
  message: string;
  icon?: string;
}

const MAX_MESSAGES = 5;

export default function OraclePage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [rateLimitInfo, setRateLimitInfo] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load chat history from localStorage on mount (with 24-hour expiry)
  useEffect(() => {
    const savedData = localStorage.getItem('oracle-chat-history');
    if (savedData) {
      try {
        const { messages: savedMessages, savedAt } = JSON.parse(savedData);
        const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
        
        // Check if chat is less than 24 hours old
        if (savedAt && savedAt > twentyFourHoursAgo) {
          setMessages(savedMessages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          })));
        } else {
          // Chat expired, clear it
          localStorage.removeItem('oracle-chat-history');
        }
      } catch (e) {
        console.error('Failed to load chat history:', e);
        localStorage.removeItem('oracle-chat-history');
      }
    }
  }, []);

  // Save chat history to localStorage whenever messages change (with timestamp)
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('oracle-chat-history', JSON.stringify({
        messages,
        savedAt: Date.now()
      }));
    }
  }, [messages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadSuggestions();
    
    // Entrance animations
    gsap.fromTo(
      '.oracle-container',
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }
    );
    
    // Floating sparkle animation
    gsap.to('.oracle-icon-float', {
      y: -8,
      duration: 2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });
  }, []);

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem('oracle-chat-history');
  };

  const loadSuggestions = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/oracle/suggestions`, {
        headers
      });

      if (response.ok) {
        const data = await response.json();
        setSuggestions(data.suggestions || []);
      }
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    }
  };

  const sendMessage = async (messageText?: string) => {
    const textToSend = messageText || input.trim();
    
    if (!textToSend || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => {
      const updated = [...prev, userMessage];
      return updated.slice(-MAX_MESSAGES);
    });
    
    setInput('');
    setIsLoading(true);

    const assistantMessage: Message = {
      role: 'assistant',
      content: '',
      timestamp: new Date()
    };

    setMessages(prev => {
      const updated = [...prev, assistantMessage];
      return updated.slice(-MAX_MESSAGES);
    });

    try {
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      abortControllerRef.current = new AbortController();

      // Optimistically decrement rate limit counters before request
      if (rateLimitInfo) {
        setRateLimitInfo({
          ...rateLimitInfo,
          hourly_remaining: Math.max(0, rateLimitInfo.hourly_remaining - 1),
          daily_remaining: Math.max(0, rateLimitInfo.daily_remaining - 1)
        });
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/oracle/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: textToSend,
          conversation_history: messages.slice(-4).map(m => ({ role: m.role, content: m.content }))
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        const errorData = await response.json();
        
        // Handle rate limit with friendly message
        if (response.status === 429) {
          // Update rate limit info to show 0 remaining (user hit the limit)
          // If rateLimitInfo is null, initialize it with default values based on auth status
          const token = localStorage.getItem('token');
          const isLoggedIn = !!token;
          
          if (rateLimitInfo) {
            setRateLimitInfo({
              ...rateLimitInfo,
              hourly_remaining: 0,
              daily_remaining: 0
            });
          } else {
            // First time hitting limit - set default tier info
            setRateLimitInfo({
              tier: isLoggedIn ? 'Logged In' : 'Anonymous',
              hourly_limit: isLoggedIn ? 10 : 3,
              daily_limit: isLoggedIn ? 50 : 10,
              hourly_remaining: 0,
              daily_remaining: 0
            });
          }
          
          const friendlyMessage = `**You've reached your Oracle request limit for now** 🌟\n\nI'm here to help, but I need a quick break! Your current limit has been reached.\n\n**Need more help?** Our community is here for you:\n• Join the **Trollbox** in the dashboard to chat with other operators and admins\n• Connect on **[Telegram](https://t.me/Interchained)** for live support\n• Reach out on **Discord** for community assistance\n\n**Want higher limits?** Consider upgrading to a premium subscription for more Oracle requests and exclusive benefits!\n\n_Thank you for being part of the Interchained community!_ 💛`;
          throw new Error(friendlyMessage);
        }
        
        throw new Error(errorData.detail || 'Failed to get response from Oracle');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const jsonStr = line.slice(6);
              try {
                const data = JSON.parse(jsonStr);
                
                if (data.chunk) {
                  accumulatedText += data.chunk;
                  setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1] = {
                      ...newMessages[newMessages.length - 1],
                      content: accumulatedText
                    };
                    return newMessages.slice(-MAX_MESSAGES);
                  });
                }

                if (data.done && data.rate_limit) {
                  setRateLimitInfo(data.rate_limit);
                }

                if (data.error) {
                  console.error('Stream error:', data.chunk);
                }
              } catch (e) {
                // Ignore JSON parse errors
              }
            }
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Request aborted');
        return;
      }

      let errorMessage = 'Failed to communicate with Oracle. Please try again.';
      
      if (typeof error === 'string') {
        errorMessage = error;
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (error?.detail) {
        errorMessage = error.detail;
      }
      
      setMessages(prev => {
        const newMessages = [...prev];
        newMessages[newMessages.length - 1] = {
          ...newMessages[newMessages.length - 1],
          content: `⚠️ ${errorMessage}`
        };
        return newMessages.slice(-MAX_MESSAGES);
      });
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleSuggestionClick = (suggestion: Suggestion) => {
    sendMessage(suggestion.message);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const getSuggestionIcon = (id: string) => {
    switch(id) {
      case 'node_registration': return Activity;
      case 'rewards_calculation': return TrendingUp;
      case 'subscription_benefits': return Star;
      case 'referral_system': return Users;
      case 'enable_2fa': return Shield;
      case 'daily_airdrops': return Gift;
      case 'maintenance_mode': return Settings;
      case 'node_monitoring': return Activity;
      default: return Sparkles;
    }
  };

  // Auto-convert plain text internal paths to Markdown links
  const autoLinkInternalPaths = (text: string): string => {
    // Match paths like /docs/node-setup, /dashboard, /pricing, etc.
    // But not if they're already in a Markdown link format [text](/path)
    const pathRegex = /(?<!\]\()(\/(docs|dashboard|pricing|settings|rules|how-it-works|oracle|resources|trollbox)([\/\w-]*)?)/g;
    
    return text.replace(pathRegex, (match) => {
      // Check if this path is already part of a markdown link
      const beforeMatch = text.substring(0, text.indexOf(match));
      if (beforeMatch.endsWith('](')) {
        return match; // Already a markdown link, don't modify
      }
      return `[${match}](${match})`;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white relative overflow-hidden">
      <AnimatedPatternBackground />
      
      {/* Premium Header */}
      <div className="oracle-container relative z-10">
        <div className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur-xl border-b border-yellow-500/20 shadow-2xl shadow-black/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative oracle-icon-float">
                  <div className="absolute inset-0 bg-yellow-400/30 rounded-full blur-xl"></div>
                  <div className="relative w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center shadow-xl shadow-yellow-500/50">
                    <Brain className="w-6 h-6 sm:w-7 sm:h-7 text-black" />
                  </div>
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-200 bg-clip-text text-transparent">
                    Oracle AI
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400">Intelligent Platform Assistant</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {messages.length > 0 && (
                  <button
                    onClick={clearChat}
                    className="p-2 rounded-lg bg-slate-800/60 hover:bg-red-500/20 border border-slate-700 hover:border-red-500/40 transition-all duration-200 group"
                    title="Clear Chat History"
                  >
                    <Trash2 className="w-4 h-4 text-slate-400 group-hover:text-red-400" />
                  </button>
                )}
                {rateLimitInfo && (
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-800/60 rounded-lg border border-yellow-500/20">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    <div className="text-xs">
                      <span className="text-slate-400">Used: </span>
                      <span className="text-yellow-400 font-bold">{rateLimitInfo.daily_limit - rateLimitInfo.daily_remaining}/{rateLimitInfo.daily_limit}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Chat Container - Trollbox Style */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[calc(100vh-180px)] flex flex-col">
          
          {/* 3D Oracle Orb - Always Visible */}
          <div className={`flex justify-center transition-all duration-500 ${
            messages.length === 0 ? 'py-8' : 'py-4'
          }`}>
            <div className={`relative transition-all duration-500 ${
              messages.length === 0 ? 'w-full max-w-lg' : 'w-32 sm:w-40'
            }`} style={{ height: messages.length === 0 ? '320px' : '160px' }}>
              <Suspense fallback={
                <div className="w-full h-full flex items-center justify-center">
                  <Loader2 className="w-12 h-12 sm:w-16 sm:h-16 animate-spin text-yellow-400" />
                </div>
              }>
                <OracleOrb3D />
              </Suspense>
              
              {/* Glow effect - pulses when Oracle is typing */}
              <div className={`absolute inset-0 bg-yellow-400/10 rounded-full blur-3xl -z-10 transition-all duration-500 ${
                isLoading ? 'animate-pulse scale-110' : ''
              }`}></div>
            </div>
          </div>

          {/* Messages Area */}
          <div 
            ref={messagesContainerRef}
            className="flex-1 overflow-y-auto py-6 space-y-4 scrollbar-thin scrollbar-thumb-yellow-500/20 scrollbar-track-transparent"
          >
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                
                <h2 className="text-3xl sm:text-4xl font-bold mb-3 bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-200 bg-clip-text text-transparent">
                  The Oracle Awaits
                </h2>
                <p className="text-sm sm:text-base text-slate-300 max-w-md mb-8">
                  Ask the all-knowing Oracle about nodes, rewards, subscriptions, and the mysteries of Interchained
                </p>
                
                {/* Quick Suggestions Grid */}
                {suggestions.length > 0 && (
                  <div className="w-full max-w-2xl">
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-4 flex items-center justify-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      Quick Questions
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {suggestions.slice(0, 6).map((suggestion) => {
                        const IconComponent = getSuggestionIcon(suggestion.id);
                        return (
                          <button
                            key={suggestion.id}
                            onClick={() => handleSuggestionClick(suggestion)}
                            className="group relative overflow-hidden bg-white/95 dark:bg-slate-800/70 hover:bg-yellow-50 dark:hover:bg-slate-800/90 border border-slate-200 dark:border-slate-700/50 hover:border-yellow-500/60 dark:hover:border-yellow-500/40 rounded-xl p-4 text-left transition-all duration-300 hover:shadow-lg hover:shadow-yellow-500/20 hover:-translate-y-0.5"
                          >
                            <div className="flex items-start gap-3">
                              <div className="mt-0.5 p-2 bg-yellow-500/10 rounded-lg group-hover:bg-yellow-500/20 transition-colors">
                                <IconComponent className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-yellow-700 dark:group-hover:text-yellow-400 transition-colors mb-1">
                                  {suggestion.title}
                                </div>
                                <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                                  {suggestion.message}
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-600 group-hover:text-yellow-600 dark:group-hover:text-yellow-400 transition-colors flex-shrink-0 mt-1" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex gap-3 animate-fadeIn ${
                      message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    {/* Avatar */}
                    <div className="flex-shrink-0">
                      {message.role === 'assistant' ? (
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center shadow-lg shadow-yellow-500/30">
                          <Brain className="w-5 h-5 sm:w-6 sm:h-6 text-black" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-slate-700 to-slate-800 rounded-full flex items-center justify-center border-2 border-slate-600">
                          <span className="text-sm font-semibold text-yellow-400">U</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Message Bubble */}
                    <div className={`flex-1 min-w-0 max-w-[85%] sm:max-w-[75%] ${message.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                      <div className="text-xs text-slate-500 mb-1.5 px-1">
                        {message.role === 'assistant' ? 'Oracle AI' : 'You'}
                      </div>
                      <div
                        className={`w-full rounded-2xl px-4 py-3 shadow-lg overflow-hidden ${
                          message.role === 'user'
                            ? 'bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 border border-yellow-500/30 shadow-yellow-500/10'
                            : 'bg-slate-800/80 backdrop-blur-sm border border-slate-700/50'
                        }`}
                        style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
                      >
                        {message.content ? (
                          <div className="prose prose-sm prose-invert max-w-full overflow-hidden" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                p: ({node, ...props}) => <p className="mb-3 last:mb-0 leading-relaxed text-slate-100 break-words" {...props} />,
                                h1: ({node, ...props}) => <h1 className="text-xl font-bold mb-2 text-yellow-400 break-words" {...props} />,
                                h2: ({node, ...props}) => <h2 className="text-lg font-bold mb-2 text-yellow-400 break-words" {...props} />,
                                h3: ({node, ...props}) => <h3 className="text-base font-semibold mb-2 text-yellow-300 break-words" {...props} />,
                                ul: ({node, ...props}) => <ul className="list-disc mb-3 space-y-1 text-slate-100 pl-5" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }} {...props} />,
                                ol: ({node, ...props}) => <ol className="list-decimal mb-3 space-y-1 text-slate-100 pl-5" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }} {...props} />,
                                li: ({node, ...props}) => <li className="leading-relaxed text-slate-100" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }} {...props} />,
                                strong: ({node, ...props}) => <strong className="font-bold text-yellow-300 break-words" {...props} />,
                                em: ({node, ...props}) => <em className="italic text-slate-200 break-words" {...props} />,
                                code: ({node, className, children, ...props}: any) => {
                                  const match = /language-(\w+)/.exec(className || '');
                                  return !match ? (
                                    <code 
                                      className="px-1.5 py-0.5 bg-slate-900/50 rounded text-yellow-300 text-sm font-mono" 
                                      style={{ 
                                        wordBreak: 'break-all', 
                                        overflowWrap: 'anywhere',
                                        maxWidth: '100%',
                                        display: 'inline-block'
                                      }} 
                                      {...props}
                                    >
                                      {children}
                                    </code>
                                  ) : (
                                    <code 
                                      className={`${className}`} 
                                      style={{ 
                                        wordBreak: 'break-all', 
                                        overflowWrap: 'anywhere', 
                                        whiteSpace: 'pre-wrap',
                                        maxWidth: '100%',
                                        display: 'block'
                                      }} 
                                      {...props}
                                    >
                                      {children}
                                    </code>
                                  );
                                },
                                pre: ({node, ...props}) => (
                                  <pre 
                                    className="bg-slate-900/50 rounded-lg p-3 mb-3" 
                                    style={{ 
                                      whiteSpace: 'pre-wrap', 
                                      wordBreak: 'break-all', 
                                      overflowWrap: 'anywhere',
                                      maxWidth: '100%',
                                      overflow: 'hidden'
                                    }} 
                                    {...props} 
                                  />
                                ),
                                blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-yellow-500/50 pl-4 italic text-slate-300 mb-3 break-words" {...props} />,
                                a: ({node, href, children, ...props}: any) => {
                                  // Detect internal links (starting with /)
                                  if (href && href.startsWith('/')) {
                                    return (
                                      <Link 
                                        href={href} 
                                        className="text-yellow-400 hover:text-yellow-300 underline inline-block font-medium"
                                        style={{ wordBreak: 'break-all', overflowWrap: 'anywhere', maxWidth: '100%' }}
                                      >
                                        {children}
                                      </Link>
                                    );
                                  }
                                  // External links
                                  return (
                                    <a 
                                      href={href} 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      className="text-yellow-400 hover:text-yellow-300 underline inline-block"
                                      style={{ wordBreak: 'break-all', overflowWrap: 'anywhere', maxWidth: '100%' }}
                                      {...props}
                                    >
                                      {children}
                                    </a>
                                  );
                                },
                              }}
                            >
                              {autoLinkInternalPaths(message.content)}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          message.role === 'assistant' && isLoading && (
                            <div className="flex items-center gap-2 text-slate-400">
                              <Loader2 className="w-4 h-4 animate-spin text-yellow-400" />
                              <span className="text-sm">The Oracle is consulting the cosmos...</span>
                            </div>
                          )
                        )}
                      </div>
                      <div className="text-xs text-slate-600 mt-1 px-1">
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input Area - Trollbox Style */}
          <div className="sticky bottom-0 bg-gradient-to-t from-slate-900 via-slate-900/98 to-slate-900/95 backdrop-blur-xl border-t border-yellow-500/20 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6">
            <form onSubmit={handleSubmit} className="flex gap-2 sm:gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask the Oracle anything about Interchained..."
                disabled={isLoading}
                className="flex-1 bg-white/95 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-300 dark:border-slate-700 focus:border-yellow-500/50 rounded-xl px-4 py-3 text-sm sm:text-base text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-yellow-500/20 transition-all disabled:opacity-50"
                maxLength={2000}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="px-5 sm:px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-black font-semibold rounded-xl transition-all duration-300 hover:shadow-xl hover:shadow-yellow-500/50 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 active:scale-95 flex items-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span className="hidden sm:inline">Send</span>
                  </>
                )}
              </button>
            </form>
            
            {/* Character count & rate limit */}
            <div className="flex items-center justify-between mt-2 px-1">
              <div className="text-xs text-slate-500">
                {input.length > 0 && `${input.length}/2000`}
              </div>
              {rateLimitInfo && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-400 rounded-md font-medium">
                    {rateLimitInfo.tier}
                  </span>
                  <span className="text-slate-500">
                    {rateLimitInfo.hourly_limit - rateLimitInfo.hourly_remaining}/{rateLimitInfo.hourly_limit} this hour
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-500">
                    {rateLimitInfo.daily_limit - rateLimitInfo.daily_remaining}/{rateLimitInfo.daily_limit} today
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: rgba(234, 179, 8, 0.2);
          border-radius: 3px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: rgba(234, 179, 8, 0.3);
        }
      `}</style>

      <Footer />
      
      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div className="md:hidden" style={{ height: '130px', minHeight: '130px', visibility: 'hidden' }} aria-hidden="true">
        ⚡ Powered by Interchained
      </div>

      <MobileBottomNav />
    </div>
  );
}
