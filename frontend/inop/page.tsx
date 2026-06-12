"use client";

import { apiUrl } from '../../lib/api';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import LoadingScreen from "../components/LoadingScreen";
import Footer from "../components/Footer";
import AnimatedPatternBackground from "../components/AnimatedPatternBackground";
import NetworkVisualization from "../components/NetworkVisualization";
import ROICalculator from "../components/ROICalculator";
import MobileBottomNav from "../components/MobileBottomNavINOP";
import InstallButton from "../components/InstallButton";
import PricingHero3D from "../components/PricingHero3D";
import ThemeToggle from "../components/ThemeToggle";
import SubscriptionPyramid from "../components/SubscriptionPyramid";
import ITCPriceCalculator from "../components/ITCPriceCalculator";
import BlogWidget from "../components/BlogWidget";
import gsap from "gsap";
import { LineChart, Line, ResponsiveContainer, YAxis } from "recharts";

interface Stats {
  poolBalance: number;
  totalNodes: number;
  activeNodes: number;
  totalOperators: number;
  networkPoints: number;
}

interface HistoricalStats {
  total_igp_earned: number;
  total_itc_earned: number;
}

interface SubscriptionStats {
  total_active_subscriptions: number;
  total_subscribers: number;
  total_daily_airdrop_pool: number;
  pending_purchases: number;
  tier_breakdown: { name: string; count: number }[];
}

interface Tier {
  id: string;
  name: string;
  duration_days: number;
  price_usd: number;
  features: string[];
  points_boost_percentage: number;
  daily_airdrop_amount: number;
  max_nodes?: number;
  benefits?: string;
}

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

export default function LandingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [historicalStats, setHistoricalStats] = useState<HistoricalStats | null>(null);
  const [subscriptionStats, setSubscriptionStats] =
    useState<SubscriptionStats | null>(null);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [pointsConfig, setPointsConfig] = useState<any>(null);
  const [heartbeatData, setHeartbeatData] = useState<
    { value: number; timestamp: string }[]
  >([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token);
    
    loadData();
    loadHeartbeat(); // Initial load

    // Fetch heartbeat from backend every 5 seconds
    const interval = setInterval(() => {
      loadHeartbeat();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const loadHeartbeat = async () => {
    try {
      const response = await axios.get(
        apiUrl('/api/monitoring/public/heartbeat'),
      );
      if (response.data.heartbeat && response.data.heartbeat.length > 0) {
        // Add unique IDs to prevent React key warnings
        const dataWithIds = response.data.heartbeat.map((point: any, index: number) => ({
          ...point,
          id: `${point.timestamp}-${index}`
        }));
        setHeartbeatData(dataWithIds);
      } else {
        // No active nodes - show flatline (120 points for 1 hour at 30s intervals)
        const flatlineData = Array.from({ length: 120 }, (_, i) => ({
          value: 0,
          timestamp: new Date(Date.now() - (120 - i) * 30000).toISOString(),
          id: `flatline-${i}`
        }));
        setHeartbeatData(flatlineData);
      }
    } catch (error) {
      console.error("Failed to load heartbeat:", error);
      // Show flatline if API fails (no random data)
      if (heartbeatData.length === 0) {
        const flatlineData = Array.from({ length: 120 }, (_, i) => ({
          value: 0,
          timestamp: new Date(Date.now() - (120 - i) * 30000).toISOString(),
          id: `flatline-${i}`
        }));
        setHeartbeatData(flatlineData);
      }
    }
  };

  useEffect(() => {
    if (!loading) {
      // Hero animations with mobile optimization
      gsap.fromTo(
        ".hero-title",
        { opacity: 0, y: -50 },
        { opacity: 1, y: 0, duration: 1, ease: "power3.out", force3D: true },
      );

      // Logo animation - scale and rotate entrance
      gsap.fromTo(
        ".hero-logo",
        { opacity: 0, scale: 0.5, rotation: -180 },
        {
          opacity: 1,
          scale: 1,
          rotation: 0,
          duration: 1.2,
          delay: 0.2,
          ease: "elastic.out(1, 0.5)",
          force3D: true,
        },
      );

      // Continuous subtle pulse and rotation for logo
      gsap.to(".hero-logo img", {
        scale: 1.05,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      gsap.to(".hero-logo img", {
        rotation: 360,
        duration: 20,
        repeat: -1,
        ease: "none",
      });

      gsap.fromTo(
        ".hero-subtitle",
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          delay: 0.5,
          ease: "power3.out",
          force3D: true,
        },
      );

      gsap.fromTo(
        ".cta-buttons",
        { opacity: 0, scale: 0.8 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.8,
          delay: 0.8,
          ease: "back.out(1.7)",
          force3D: true,
        },
      );

      // Enhanced Floating 3D blocks animation - mobile optimized with complex motion
      const blocks = document.querySelectorAll(".floating-block");
      blocks.forEach((block, index) => {
        // Complex floating motion
        gsap.to(block, {
          y: index % 2 === 0 ? -40 : 50,
          x: index % 3 === 0 ? -30 : 30,
          duration: 4 + (index % 4),
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          force3D: true,
          delay: index * 0.15,
        });

        // Continuous 3D rotation
        gsap.to(block, {
          rotationX: index % 2 === 0 ? 360 : -360,
          rotationY: index % 3 === 0 ? 360 : -360,
          duration: 20 + (index % 10),
          repeat: -1,
          ease: "none",
          force3D: true,
        });

        // Scale pulsing for depth
        gsap.to(block, {
          scale: 1 + 0.15 * (index % 3),
          duration: 2.5 + (index % 2),
          repeat: -1,
          yoyo: true,
          ease: "power1.inOut",
          delay: index * 0.1,
        });

        // Opacity pulsing for glow effect
        gsap.to(block, {
          opacity: 0.3 + 0.2 * (index % 2),
          duration: 3 + (index % 3),
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: index * 0.2,
        });
      });

      // Stats and tier animations with mobile optimization
      gsap.fromTo(
        ".stat-card",
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.15,
          delay: 0.9,
          ease: "power3.out",
          force3D: true,
        },
      );

      gsap.fromTo(
        ".tier-card",
        { opacity: 0, scale: 0.9 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.6,
          stagger: 0.2,
          delay: 1.2,
          ease: "power2.out",
          force3D: true,
        },
      );
    }
  }, [loading]);

  const loadData = async () => {
    try {
      const [statsRes, tiersRes, pointsRes, subStatsRes, testimonialsRes, historicalRes] = await Promise.all([
        axios
          .get(apiUrl('/api/monitoring/public/stats'))
          .catch(() => ({ data: {} })),
        axios
          .get(apiUrl('/api/subscriptions/tiers'))
          .catch(() => ({ data: { tiers: [] } })),
        axios
          .get(apiUrl('/api/points/public/summary'))
          .catch(() => ({ data: {} })),
        axios
          .get(apiUrl('/api/subscriptions/public/stats'))
          .catch(() => ({ data: {} })),
        axios
          .get(apiUrl('/api/monitoring/public/testimonials'))
          .catch(() => ({ data: [] })),
        axios
          .get(apiUrl('/api/monitoring/public/historical-stats'))
          .catch(() => ({ data: { total_igp_earned: 0, total_itc_earned: 0 } })),
      ]);

      setStats({
        poolBalance: statsRes.data.pool_balance || 0,
        totalNodes: statsRes.data.total_nodes || 0,
        activeNodes: statsRes.data.active_nodes || 0,
        totalOperators: statsRes.data.total_operators || 0,
        networkPoints: statsRes.data.network_points || 0,
      });

      setHistoricalStats({
        total_igp_earned: historicalRes.data.total_igp_earned || 0,
        total_itc_earned: historicalRes.data.total_itc_earned || 0,
      });

      setSubscriptionStats({
        total_active_subscriptions:
          subStatsRes.data.total_active_subscriptions || 0,
        total_subscribers: subStatsRes.data.total_subscribers || 0,
        total_daily_airdrop_pool: subStatsRes.data.total_daily_airdrop_pool || 0,
        pending_purchases: subStatsRes.data.pending_purchases || 0,
        tier_breakdown: subStatsRes.data.tier_breakdown || [],
      });

      setTiers(tiersRes.data.tiers || []);
      setPointsConfig(pointsRes.data);
      setTestimonials(testimonialsRes.data || []);
    } catch (err) {
      console.error("Failed to load landing page data", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingScreen onDismiss={() => setLoading(false)} />;
  }

  const handleGetStarted = async () => {
    const token = localStorage.getItem("token");

    if (token) {
      // Verify token is valid by attempting an authenticated request
      try {
        await axios.get(apiUrl('/api/auth/me'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        // Token is valid, go to dashboard
        router.push("/dashboard");
      } catch (err) {
        // Token is invalid/expired, clear it and go to login
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        router.push("/auth/login");
      }
    } else {
      // No token, go to login
      router.push("/auth/login");
    }
  };

  const handleAuthAction = () => {
    if (isLoggedIn) {
      router.push("/dashboard");
    } else {
      router.push("/auth/login");
    }
  };

  return (
    <div className="min-h-screen transition-colors duration-300" style={{ background: 'var(--body-bg)', color: 'var(--text-primary)' }}>
      {/* Sophisticated Animated Honeycomb Pattern Background */}
      <AnimatedPatternBackground />

      {/* Header */}
      <header className="backdrop-blur-sm sticky top-0 z-50 relative transition-all duration-300" style={{ borderBottom: '1px solid var(--glass-border)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex justify-between items-center">
          <button onClick={() => router.push('/hub')} className="flex items-center gap-3 cursor-pointer transition-transform hover:scale-105 bg-transparent border-0 outline-none" style={{ background: 'transparent', padding: 0, border: 'none', color: 'transparent' }}>
            <img
              src="/images/interchained-logo.png"
              alt="Interchained Logo"
              className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 object-contain"
              style={{ imageRendering: "crisp-edges", background: 'transparent', border: 'none' }}
            />
            <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent" style={{ background: 'linear-gradient(to right, rgb(250, 204, 21), rgb(202, 138, 4))', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
              Interchained
            </h1>
          </button>
          <nav className="hidden md:flex items-center gap-6">
            <button
              onClick={() => router.push('/pricing')}
              className="transition-colors font-medium hover-gold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Pricing
            </button>
            <button
              onClick={() => router.push('/how-it-works')}
              className="transition-colors font-medium hover-gold"
              style={{ color: 'var(--text-secondary)' }}
            >
              How It Works
            </button>
            <button
              onClick={() => router.push('/rules')}
              className="transition-colors font-medium hover-gold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Rules
            </button>
            <button
              onClick={() => router.push('/docs/node-setup')}
              className="transition-colors font-medium hover-gold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Documentation
            </button>
            <ThemeToggle />
            <div className="flex flex-col gap-2">
              <button
                onClick={handleAuthAction}
                className="mining-btn-secondary px-4 sm:px-6 py-2 text-sm sm:text-base"
              >
                {isLoggedIn ? "CORE" : "Login"}
              </button>
              <InstallButton />
            </div>
          </nav>
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <div className="flex flex-col gap-2">
              <button
                onClick={handleAuthAction}
                className="mining-btn-secondary px-3 py-2 text-sm"
              >
                {isLoggedIn ? "CORE" : "Login"}
              </button>
              <InstallButton />
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 py-[20vh] text-center">
        <div className="hero-title text-5xl md:text-6xl font-bold mb-8 leading-tight">
          <span className="bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(234,179,8,0.3)]">
            Interchained Node
          </span>
          <br />
          <span className="bg-gradient-to-r from-yellow-300 via-yellow-400 to-yellow-500 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(234,179,8,0.3)]">
            Operators Protocol
          </span>
        </div>

        {/* <div className="hero-logo flex justify-center my-8">
          <img 
            src="/images/interchained-logo-hq.png" 
            alt="Interchained Logo" 
            className="w-20 h-20 object-contain"
            style={{ 
              filter: 'drop-shadow(0 0 30px rgba(240, 185, 11, 0.3))'
            }}
          />
        </div> */}

        <div className="flex justify-center my-8">
          <PricingHero3D shape="cube" />
        </div>

        <p className="hero-subtitle text-xl md:text-2xl mb-6 max-w-4xl mx-auto font-light leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Join the <strong className="font-semibold" style={{ color: 'var(--gold)' }}>premier</strong> blockchain node monitoring platform
        </p>

        <p className="hero-subtitle text-base md:text-lg max-w-3xl mx-auto" style={{ color: 'var(--text-secondary)' }}>
          <strong className="font-semibold">Earn rewards</strong> from a shared pool, <strong className="font-semibold">track real-time performance</strong>, and
          unlock <strong className="font-semibold" style={{ color: 'var(--gold)' }}>elite benefits</strong> with our premium subscription system
        </p>
      </section>

      {/* Live Network Heartbeat */}
      
      {/* VERSION 1 - SMOOTH CURVES (monotone) - Original styling
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <div className="max-w-2xl mx-auto">
          <div className="glass-container">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm font-semibold text-yellow-400">
                  Network Heartbeat
                </span>
              </div>
              <span className="text-xs text-gray-400">Live</span>
            </div>
            <div className="w-full -mt-2" style={{ height: "120px" }}>
              {heartbeatData && heartbeatData.length > 0 ? (
                <ResponsiveContainer width="100%" height={120}>
                  <LineChart
                    data={heartbeatData}
                    margin={{ top: 0, right: 5, left: 5, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient
                        id="heartbeatGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="30%" stopColor="#10b981" />
                        <stop offset="45%" stopColor="#22c55e" />
                        <stop offset="50%" stopColor="#eab308" />
                        <stop offset="55%" stopColor="#22c55e" />
                        <stop offset="70%" stopColor="#10b981" />
                        <stop offset="85%" stopColor="#f97316" />
                        <stop offset="100%" stopColor="#ef4444" />
                      </linearGradient>
                    </defs>
                    <YAxis domain={[0.2, 1.0]} hide />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="url(#heartbeatGradient)"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500 text-sm">
                  Loading heartbeat...
                </div>
              )}
            </div>
            <div className="text-xs text-center text-gray-500 mt-2">
              Live network health - Last hour
            </div>
          </div>
        </div>
      </section>
      */}
      
      {/* VERSION 2 - SHARP ECG SPIKES (linear) - Realistic heartbeat
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <div className="max-w-2xl mx-auto">
          <div className="glass-container">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm font-semibold text-yellow-400">
                  Network Heartbeat
                </span>
              </div>
              <span className="text-xs text-gray-200">Live</span>
            </div>
            <div className="w-full -mt-2" style={{ height: "120px" }}>
              {heartbeatData && heartbeatData.length > 0 ? (
                <ResponsiveContainer width="100%" height={120}>
                  <LineChart
                    data={heartbeatData}
                    margin={{ top: 0, right: 5, left: 5, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient
                        id="heartbeatGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="30%" stopColor="#10b981" />
                        <stop offset="45%" stopColor="#22c55e" />
                        <stop offset="50%" stopColor="#eab308" />
                        <stop offset="55%" stopColor="#22c55e" />
                        <stop offset="70%" stopColor="#10b981" />
                        <stop offset="85%" stopColor="#f97316" />
                        <stop offset="100%" stopColor="#ef4444" />
                      </linearGradient>
                    </defs>
                    <YAxis domain={[0.2, 1.0]} hide />
                    <Line
                      type="linear"
                      dataKey="value"
                      stroke="url(#heartbeatGradient)"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-200 text-sm">
                  Loading heartbeat...
                </div>
              )}
            </div>
            <div className="text-xs text-center text-gray-200 mt-2">
              Live network health - {typeof window !== 'undefined' && window.innerWidth < 768 ? 'Last 30 min' : 'Last hour'}
            </div>
          </div>
        </div>
      </section>
      */}
      
      {/* VERSION 3 - ULTRA-REALISTIC ECG - Enhanced randomness & organic patterns - ACTIVE */}
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <div className="max-w-2xl mx-auto">
          <div className="glass-container">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm font-semibold text-yellow-400">
                  Network Heartbeat
                </span>
              </div>
              <span className="text-xs text-gray-200">Live 30s</span>
            </div>
            <div className="w-full -mt-2" style={{ height: "120px" }}>
              {heartbeatData && heartbeatData.length > 0 ? (
                <ResponsiveContainer width="100%" height={120}>
                  <LineChart
                    data={
                      typeof window !== 'undefined' && window.innerWidth < 768
                        ? heartbeatData.slice(-60) // Mobile: last 30 min (60 points)
                        : heartbeatData // Desktop: full hour (120 points)
                    }
                    margin={{ top: 0, right: 5, left: 5, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient
                        id="heartbeatGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="30%" stopColor="#10b981" />
                        <stop offset="45%" stopColor="#22c55e" />
                        <stop offset="50%" stopColor="#eab308" />
                        <stop offset="55%" stopColor="#22c55e" />
                        <stop offset="70%" stopColor="#10b981" />
                        <stop offset="85%" stopColor="#f97316" />
                        <stop offset="100%" stopColor="#ef4444" />
                      </linearGradient>
                    </defs>
                    <YAxis domain={[0.2, 1.0]} hide />
                    <Line
                      type="linear"
                      dataKey="value"
                      stroke="url(#heartbeatGradient)"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-200 text-sm">
                  Loading heartbeat...
                </div>
              )}
            </div>
            <div className="text-xs text-center text-gray-200 mt-2">
              Live network health - {typeof window !== 'undefined' && window.innerWidth < 768 ? 'Last 30 min' : 'Last hour'}
            </div>
          </div>
        </div>
      </section>

      {/* Get Started Now */}
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <div className="cta-buttons flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center px-4">
          <button
            onClick={handleGetStarted}
            className="mining-btn px-8 sm:px-10 py-4 sm:py-5 text-base md:text-lg w-full sm:w-auto"
          >
            Get Started Now
          </button>
          <button
            onClick={() =>
              document
                .getElementById("how-it-works")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="mining-btn-secondary px-8 sm:px-10 py-4 sm:py-5 text-base md:text-lg w-full sm:w-auto"
          >
            Learn More
          </button>
          <button
            onClick={() => router.push('/docs/node-setup')}
            className="mining-btn-secondary px-8 sm:px-10 py-4 sm:py-5 text-base md:text-lg w-full sm:w-auto"
          >
            Documentation
          </button>
        </div>
      </section>

      {/* ROI Calculator */}
      <section className="max-w-7xl mx-auto px-6 section-spacing">
        <ROICalculator />
      </section>

      {/* ITC Price Calculator */}
      <ITCPriceCalculator />

      {/* Historical All-Time Stats - PROMINENT */}
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-8 text-yellow-400">
          🏆 All-Time Achievements
        </h3>
        <p className="text-base md:text-lg text-gray-300 mb-16 max-w-3xl mx-auto">
          Running totals of all operator earnings since genesis. These numbers never reset.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="glass-stat-card relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-transparent"></div>
            <div className="relative z-10">
              <div className="text-yellow-400 text-5xl mb-4">💰</div>
              <div className="text-4xl md:text-5xl font-bold text-yellow-400 mb-2">
                {historicalStats?.total_itc_earned.toFixed(2) || "0.00"} ITC
              </div>
              <div className="text-gray-200 text-base md:text-lg font-semibold mb-1">
                Total ITC Operators Earned
              </div>
              <div className="text-gray-400 text-sm">
                All-time airdrops + daily payouts
              </div>
            </div>
          </div>

          <div className="glass-stat-card relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent"></div>
            <div className="relative z-10">
              <div className="text-purple-400 text-5xl mb-4">⚡</div>
              <div className="text-4xl md:text-5xl font-bold text-purple-400 mb-2">
                {historicalStats?.total_igp_earned.toFixed(0) || "0"} IGP
              </div>
              <div className="text-gray-200 text-base md:text-lg font-semibold mb-1">
                Total IGP Operators Earned
              </div>
              <div className="text-gray-400 text-sm">
                All-time points with bonuses & boosts
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Stats */}
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-24 text-yellow-400">
          Live Network Statistics
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="glass-stat-card">
            <div className="text-yellow-400 text-4xl mb-2">💰</div>
            <div className="text-3xl font-bold text-yellow-400 mb-1">
              {stats?.poolBalance.toFixed(2)} ITC
            </div>
            <div className="text-gray-200 text-sm font-medium">Total Pool Balance</div>
          </div>

          <div className="glass-stat-card">
            <div className="text-yellow-400 text-4xl mb-2">🟢</div>
            <div className="text-3xl font-bold text-green-400 mb-1">
              {stats?.activeNodes}/{stats?.totalNodes}
            </div>
            <div className="text-gray-200 text-sm font-medium">Active Nodes</div>
          </div>

          <div className="glass-stat-card">
            <div className="text-yellow-400 text-4xl mb-2">👥</div>
            <div className="text-3xl font-bold text-blue-400 mb-1">
              {stats?.totalOperators}
            </div>
            <div className="text-gray-200 text-sm font-medium">Registered Operators</div>
          </div>

          <div className="glass-stat-card">
            <div className="text-yellow-400 text-4xl mb-2">⚡</div>
            <div className="text-3xl font-bold text-purple-400 mb-1">
              {stats?.networkPoints.toFixed(0)} IGP
            </div>
            <div className="text-gray-200 text-sm font-medium">Network Rewards</div>
          </div>
        </div>
      </section>

      {/* Subscription Stats */}
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-24 text-yellow-400">
          Elite Subscription Stats
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="glass-stat-card">
            <div className="text-yellow-400 text-4xl mb-2">💎</div>
            <div className="text-3xl font-bold text-yellow-400 mb-1">
              {subscriptionStats?.total_active_subscriptions || 0}
            </div>
            <div className="text-gray-200 text-sm font-medium">
              Active ELITE Subscribers
            </div>
          </div>

          <div className="glass-stat-card">
            <div className="text-yellow-400 text-4xl mb-2">🎁</div>
            <div className="text-3xl font-bold text-green-400 mb-1">
              {subscriptionStats?.total_daily_airdrop_pool?.toFixed(1) || 0} ITC
            </div>
            <div className="text-gray-200 text-sm font-medium">Daily Airdrop Pool</div>
          </div>

          <div className="glass-stat-card">
            <div className="text-yellow-400 text-4xl mb-2">🚀</div>
            <div className="text-3xl font-bold text-purple-400 mb-1">
              +
              {tiers.length > 0
                ? Math.max(...tiers.map((t) => t.points_boost_percentage))
                : 0}
              %
            </div>
            <div className="text-gray-200 text-sm font-medium">Max Points Boost</div>
          </div>

          <div className="glass-stat-card">
            <div className="text-yellow-400 text-4xl mb-2">⏰</div>
            <div className="text-3xl font-bold text-yellow-400">24h</div>
            <div className="text-sm text-gray-200 font-medium">Payout Cycle</div>
          </div>
        </div>
      </section>

      {/* Elite Subscription Tiers */}
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-10 text-yellow-400">
          Elite Subscription Tiers
        </h3>
        <p className="text-center text-gray-200 text-base md:text-lg section-spacing max-w-2xl mx-auto">
          Unlock <strong className="font-semibold text-yellow-400">premium features</strong>, <strong className="font-semibold">boost your earnings</strong>, and claim <strong className="font-semibold">daily airdrops</strong>
          with our ELITE subscription system
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {tiers
            .sort((a, b) => b.duration_days - a.duration_days)
            .map((tier, idx) => (
              <div
                key={tier.id}
                className={`glass-tier-card ${idx === 0 ? "featured" : ""}`}
              >
                {idx === 0 && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-yellow-500 to-yellow-600 px-6 py-1 rounded-full text-black font-bold text-sm">
                    BEST VALUE
                  </div>
                )}

                <h4 className="text-xl md:text-2xl font-bold text-yellow-400 mb-2">
                  {tier.name}
                </h4>
                <div className="text-3xl md:text-4xl font-bold text-white mb-1">
                  ${tier.price_usd}
                </div>
                <div className="text-gray-200 text-sm mb-6">
                  {tier.duration_days} days
                </div>

                <div className="space-y-3 mb-8 flex flex-col items-center">
                  <div className="flex items-center justify-center gap-2 text-green-400">
                    <span>✓</span>
                    <span>+{tier.points_boost_percentage}% IGP Rewards Boost</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 text-green-400">
                    <span>✓</span>
                    <span>Daily {tier.daily_airdrop_amount} ITC Airdrop</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 text-cyan-400">
                    <span>🖥️</span>
                    <span className="font-bold">
                      Up to {tier.max_nodes || 5} Nodes
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-2 text-green-400">
                    <span>✓</span>
                    <span>Priority Support</span>
                  </div>
                  {tier.benefits && tier.benefits.split('\n').map((benefit: string, i: number) => (
                    benefit.trim() && (
                      <div key={i} className="flex items-center justify-center gap-2 text-purple-400">
                        <span>✓</span>
                        <span>{benefit.trim()}</span>
                      </div>
                    )
                  ))}
                </div>

                <button
                  onClick={() => router.push(`/subscribe?tier=${tier.id}`)}
                  className={`w-full py-3 ${idx === 0 ? "mining-btn" : "mining-btn-secondary"}`}
                >
                  Subscribe Now
                </button>
              </div>
            ))}
        </div>
      </section>

      {/* 3D Subscription Pyramid Visualization */}
      {/* <SubscriptionPyramid /> */}

      {/* How It Works */}
      <section
        id="how-it-works"
        className="max-w-7xl mx-auto px-6 section-spacing text-center"
      >
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-10 text-yellow-400">
          How It Works
        </h3>
        <p className="text-center text-gray-200 text-base md:text-lg mb-24 max-w-2xl mx-auto">
          Join the network in <strong className="font-semibold text-yellow-400">minutes</strong> and start <strong className="font-semibold">earning rewards</strong> from our shared
          pool
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16">
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
              1
            </div>
            <h4 className="text-lg md:text-xl font-bold mb-3 text-yellow-400">
              Subscribe
            </h4>
            <p className="text-gray-200 text-sm md:text-base">
              Choose your <strong className="text-yellow-400">ELITE tier</strong> and pay with <strong>cryptocurrency</strong> (USDT)
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
              2
            </div>
            <h4 className="text-lg md:text-xl font-bold mb-3 text-yellow-400">Register</h4>
            <p className="text-gray-200 text-sm md:text-base">
              Create your account with your subscription token or referral code
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
              3
            </div>
            <h4 className="text-lg md:text-xl font-bold mb-3 text-yellow-400">
              Add Nodes
            </h4>
            <p className="text-gray-200 text-sm md:text-base">
              Register your blockchain nodes with <strong className="text-yellow-400">P2P endpoint details</strong>
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
              4
            </div>
            <h4 className="text-lg md:text-xl font-bold mb-3 text-yellow-400">
              Earn Rewards
            </h4>
            <p className="text-gray-200 text-sm md:text-base">
              Earn IGP rewards <strong className="font-semibold text-yellow-400">every 30 seconds!</strong> Receive <strong className="font-semibold">daily ITC payouts</strong> from the pool + <strong className="font-semibold">daily airdrops</strong> for ELITE subscribers 🎁
            </p>
          </div>
        </div>
      </section>

      {/* Social Proof - Testimonials */}
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-10 text-yellow-400">
          What Operators Are Saying
        </h3>
        <p className="text-gray-200 text-base md:text-lg mb-16 max-w-2xl mx-auto">
          Join the <strong className="font-semibold">growing community</strong> of node operators earning <strong className="font-semibold text-yellow-400">passive rewards</strong>
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.length > 0 ? (
            testimonials.map((testimonial) => (
              <div
                key={testimonial.id}
                className="glass-feature-card text-left relative overflow-hidden group hover:border-yellow-400/40 transition-all duration-300"
              >
                <div className="flex items-center gap-4 mb-4">
                  {testimonial.profile_photo ? (
                    <div className="w-14 h-14 flex-shrink-0 rounded-full overflow-hidden">
                      <img
                        src={testimonial.profile_photo}
                        alt={testimonial.author_name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={`w-14 h-14 flex-shrink-0 rounded-full bg-gradient-to-br ${testimonial.author_avatar_color} flex items-center justify-center text-2xl font-bold text-white`}
                    >
                      {testimonial.author_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-white">
                      {testimonial.author_name}
                    </div>
                    <div className="text-sm text-gray-200">
                      @{testimonial.author_handle}
                    </div>
                  </div>
                </div>

                <p className="text-gray-100 text-sm md:text-base leading-relaxed">
                  {testimonial.content}
                </p>
              </div>
            ))
          ) : (
            <div className="col-span-full text-gray-200">
              No testimonials available yet
            </div>
          )}
        </div>
      </section>

      {/* Blog Widget - Latest Insights */}
      <BlogWidget />

      {/* Features Showcase */}
      <section className="max-w-7xl mx-auto px-6 section-spacing text-center">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-24 text-yellow-400">
          Platform Features
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
          <div className="glass-feature-card">
            <div className="text-4xl mb-4">📊</div>
            <h4 className="text-xl md:text-2xl font-bold mb-3 text-yellow-400">
              Real-Time Monitoring
            </h4>
            <p className="text-gray-200 text-sm md:text-base">
              Track P2P connectivity and blockchain sync status with 30-second
              health checks. View performance with animated sparkline charts and
              detailed status intel.
            </p>
          </div>

          <div className="glass-feature-card">
            <div className="text-4xl mb-4">💎</div>
            <h4 className="text-xl md:text-2xl font-bold mb-3 text-yellow-400">
              Pool-Based Rewards
            </h4>
            <p className="text-gray-200 text-sm md:text-base">
              Earn proportional rewards from a shared pool based on node
              performance points. 24-hour payout cycles with uptime bonuses and
              fair distribution.
            </p>
          </div>

          <div className="glass-feature-card">
            <div className="text-4xl mb-4">🎁</div>
            <h4 className="text-xl md:text-2xl font-bold mb-3 text-yellow-400">
              Referral System
            </h4>
            <p className="text-gray-200 text-sm md:text-base">
              Earn {pointsConfig?.referral_bonus_percentage || 10}% bonus on your referrals' points automatically. Share your
              unique invite code and grow your network while increasing your
              rewards.
            </p>
          </div>

          <div className="glass-feature-card">
            <div className="text-4xl mb-4">🔐</div>
            <h4 className="text-xl md:text-2xl font-bold mb-3 text-yellow-400">
              Secure & Transparent
            </h4>
            <p className="text-gray-200 text-sm md:text-base">
              Role-based access control, JWT authentication, 2FA support, and
              full reward transparency. Export payout data and track every IGP
              earned.
            </p>
          </div>
        </div>
      </section>

      {/* Network Visualization */}
      <NetworkVisualization />

      {/* Reward Formula */}
      {pointsConfig && (
        <section className="max-w-4xl mx-auto px-6 section-spacing text-center">
          <div className="glass-formula-card mt-48 md:mt-64">
            <h3 className="text-xl md:text-2xl font-bold text-center mb-6 pt-[10vh] text-yellow-400">
              Reward Formula
            </h3>
            <div className="bg-black/50 rounded-lg p-6 font-mono text-sm md:text-base text-gray-100 mb-6">
              <div className="mb-2">
                P2P Online:{" "}
                <span className="text-yellow-400">
                  {pointsConfig.points_per_hour || 0} pts/hr
                </span>
              </div>
              {pointsConfig.uptime_bonus_enabled && (
                <div className="mb-2">
                  + Uptime Bonus:{" "}
                  <span className="text-purple-400">Up to 20%</span> (based on
                  network leader)
                </div>
              )}
              <div className="mb-2">
                + Premium Boost:{" "}
                <span className="text-cyan-400">+5%</span> (subscription tiers)
              </div>
              <div className="mt-4 pt-4 border-t border-yellow-500/30">
                Your Rewards = (Your Points / Total Network Points) × Pool
                Balance
              </div>
            </div>
            <p className="text-center text-gray-200 text-sm">
              Points are calculated every 30 seconds. Payouts occur every 24
              hours.
            </p>
          </div>
        </section>
      )}

      {/* Call to Action */}
      <section className="max-w-4xl mx-auto px-6 section-spacing text-center">
        <h3 className="text-3xl md:text-4xl font-bold mb-10 bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
          Ready to Join the Elite?
        </h3>
        <p className="text-lg md:text-xl text-gray-100 mb-8">
          Start monitoring your nodes and <strong className="font-semibold text-yellow-400">earning rewards today</strong>
        </p>
        <button
          onClick={handleGetStarted}
          className="mining-btn px-8 sm:px-10 py-4 sm:py-5 text-base md:text-lg"
        >
          Get Started Now
        </button>
      </section>

      <Footer />
      
      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div className="md:hidden" style={{ height: '130px', minHeight: '130px', visibility: 'hidden' }} aria-hidden="true">
        ⚡ Powered by Interchained
      </div>
      
      <MobileBottomNav />
    </div>
  );
}
