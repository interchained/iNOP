"use client";

import { apiUrl } from "../../../lib/api";
import { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  BookOpen,
  Trophy,
  Zap,
  Users,
  Calculator,
  HelpCircle,
  ArrowLeft,
  TrendingUp,
  Clock,
  CheckCircle,
  Shield,
  Coins,
  Award,
  Rocket,
  DollarSign,
  Wallet,
  AlertCircle,
  Laptop,
  Cpu,
  Wifi,
  Scale,
  GraduationCap,
  Network,
  CalendarClock,
  Activity,
} from "lucide-react";
import { useRouter } from "next/navigation";

const AnimatedPatternBackground = dynamic(
  () => import("../../components/AnimatedPatternBackground"),
  { ssr: false },
);
const MobileBottomNav = dynamic(() => import("../../components/MobileBottomNav"), {
  ssr: false,
});
const Footer = dynamic(() => import("../../components/Footer"), { ssr: false });

interface SubscriptionTier {
  id: string;
  name: string;
  price: number;
  duration_days: number;
  node_limit: number;
  points_boost_percentage: number;
  daily_airdrop_amount: number;
  priority_support: boolean;
}

interface PointsConfig {
  points_per_hour: number;
  uptime_bonus_enabled: boolean;
  referral_bonus_percentage: number;
}

export default function RulesPage() {
  const router = useRouter();
  const [tiers, setTiers] = useState<SubscriptionTier[]>([]);
  const [pointsConfig, setPointsConfig] = useState<PointsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [activeOsTab, setActiveOsTab] = useState<"windows" | "linux">(
    "windows",
  );

  useEffect(() => {
    setMounted(true);
    const fetchData = async () => {
      try {
        const [tiersRes, configRes] = await Promise.all([
          fetch(apiUrl("/api/subscriptions/tiers")),
          fetch(apiUrl("/api/admin/points-config")).catch(() => ({
            ok: false,
            json: async () => null,
          })),
        ]);

        if (tiersRes.ok) {
          const tiersData = await tiersRes.json();
          setTiers(tiersData);
        }

        if ("json" in configRes && configRes.ok) {
          const configData = await configRes.json();
          setPointsConfig(configData);
        } else {
          setPointsConfig({
            points_per_hour: 1.0,
            uptime_bonus_enabled: true,
            referral_bonus_percentage: 10.0,
          });
        }
      } catch (error) {
        console.error("Failed to load config:", error);
        setPointsConfig({
          points_per_hour: 1.0,
          uptime_bonus_enabled: true,
          referral_bonus_percentage: 10.0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const basePPH = pointsConfig?.points_per_hour || 1.0;
  const referralBonus = pointsConfig?.referral_bonus_percentage || 10.0;
  const uptimeBonusEnabled = pointsConfig?.uptime_bonus_enabled ?? true;

  // Get maximum subscription boost percentage across all tiers
  const subscriptionBoost =
    tiers.length > 0
      ? Math.max(...tiers.map((t) => t.points_boost_percentage))
      : 5;
  const boostMultiplier = 1 + subscriptionBoost / 100;

  return (
    <div className="min-h-screen bg-black text-white pb-24 md:pb-8 relative">
      {mounted && <AnimatedPatternBackground />}

      {/* Header */}
      <div className="sticky top-0 z-50 bg-black/80 backdrop-blur-xl border-b border-[#F0B90B]/20">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="flex items-center gap-2 text-gray-400 hover:text-[#F0B90B] transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Home</span>
            </Link>
            <div className="flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-[#F0B90B]" />
              <h1 className="text-xl md:text-2xl font-bold">
                Operator Handbook
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0B90B]/10 border border-[#F0B90B]/30 rounded-full mb-6">
            <BookOpen className="w-5 h-5 text-[#F0B90B]" />
            <span className="text-sm font-semibold text-[#F0B90B]">
              Complete Guide
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-[#F0B90B] via-yellow-400 to-[#F0B90B] bg-clip-text text-transparent">
            How to Earn with Interchained
          </h2>
          <p className="text-lg md:text-xl text-gray-400 max-w-3xl mx-auto">
            Think of it like this: You run a node (like running a store), stay
            online to earn points, and get paid your share from a pool every
            day. Here's everything explained in plain English.
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="space-y-8">
          {/* The Big Picture */}
          <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-[#F0B90B]/10 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-[#F0B90B]" />
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">
                The Big Picture
              </h3>
            </div>

            <div className="prose prose-invert max-w-none">
              <p className="text-lg text-gray-300 leading-relaxed mb-4">
                <span className="text-[#F0B90B] font-semibold">
                  Imagine a neighborhood watch program where everyone who
                  participates gets paid from a shared fund.
                </span>{" "}
                The more hours you work and the better you do your job, the
                bigger your share of the money at the end of the month.
              </p>
              <p className="text-gray-400 leading-relaxed">
                That's basically how Interchained works, except instead of
                watching a neighborhood, you're running a computer program
                (called a "node") that helps secure the Interchained blockchain
                network. Every day, there's a pot of money (ITC coins) that gets
                split among all the node operators based on how well they
                performed.
              </p>
            </div>
          </section>

          {/* How It Works - Simple Steps */}
          <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Zap className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">
                How It Works (3 Simple Steps)
              </h3>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-6">
              <div className="bg-black/50 border border-gray-800 rounded-xl p-6">
                <div className="w-12 h-12 rounded-xl bg-[#F0B90B]/10 flex items-center justify-center mb-4">
                  <span className="text-2xl font-bold text-[#F0B90B]">1</span>
                </div>
                <h4 className="text-xl font-semibold mb-3">
                  Keep Your Node Running
                </h4>
                <p className="text-gray-400 leading-relaxed">
                  Your node is like a worker showing up to work. Every{" "}
                  <span className="text-white font-semibold">30 seconds</span>,
                  we check if your node is online and working properly. Think of
                  it like a supervisor checking if you're at your desk.
                </p>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-6">
                <div className="w-12 h-12 rounded-xl bg-[#F0B90B]/10 flex items-center justify-center mb-4">
                  <span className="text-2xl font-bold text-[#F0B90B]">2</span>
                </div>
                <h4 className="text-xl font-semibold mb-3">
                  Earn Points (IGP)
                </h4>
                <p className="text-gray-400 leading-relaxed">
                  Each time your node is online and working, you earn{" "}
                  <span className="text-white font-semibold">IGP</span> (think
                  of it like "work hours" or "loyalty points"). The more time
                  you're online, the more points you collect.
                </p>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-6">
                <div className="w-12 h-12 rounded-xl bg-[#F0B90B]/10 flex items-center justify-center mb-4">
                  <span className="text-2xl font-bold text-[#F0B90B]">3</span>
                </div>
                <h4 className="text-xl font-semibold mb-3">Get Paid Daily</h4>
                <p className="text-gray-400 leading-relaxed">
                  Every{" "}
                  <span className="text-white font-semibold">24 hours</span>,
                  the reward pool is divided up. Your share depends on how many
                  points you earned compared to everyone else. More points =
                  bigger paycheck!
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-500/10 to-transparent border-l-4 border-blue-400 p-4 rounded">
              <p className="text-sm text-gray-300">
                <span className="font-semibold text-blue-400">
                  Real Example:
                </span>{" "}
                If you earned 100 points and everyone together earned 1,000
                points total, you get 10% of the daily pool. If the pool has 500
                ITC that day, you'd get 50 ITC!
              </p>
            </div>
          </section>

          {/* What is IGP */}
          <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <Award className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">
                What is IGP? (Your Work Score)
              </h3>
            </div>

            <div className="prose prose-invert max-w-none">
              <p className="text-lg text-gray-300 leading-relaxed mb-4">
                <span className="text-[#F0B90B] font-semibold">
                  IGP stands for "Interchained Genesis Points"
                </span>{" "}
                - but you can think of them like{" "}
                <span className="text-white font-semibold">
                  work hours or performance points
                </span>
                .
              </p>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-6 my-6">
                <h4 className="text-lg font-semibold mb-4 text-[#F0B90B]">
                  Here's how you earn IGP:
                </h4>
                <ul className="space-y-3 text-gray-400">
                  <li className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-[#F0B90B] mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-white font-semibold">
                        Base Earnings:
                      </span>{" "}
                      Every 30 seconds your node is online, you earn{" "}
                      {(basePPH / 120).toFixed(4)} IGP. That's {basePPH} points
                      per hour, or {basePPH * 24} points per full day if you
                      stay online 24/7.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Zap className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-white font-semibold">
                        Subscription Boost:
                      </span>{" "}
                      If you're a paying subscriber, you earn up to{" "}
                      {subscriptionBoost}% MORE points depending on your tier.
                      At the highest tier, instead of{" "}
                      {(basePPH / 120).toFixed(4)} IGP per check, you'd earn{" "}
                      {((basePPH / 120) * boostMultiplier).toFixed(4)} IGP.
                      Small boost, but it adds up!
                    </div>
                  </li>
                  {uptimeBonusEnabled && (
                    <li className="flex items-start gap-3">
                      <TrendingUp className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="text-white font-semibold">
                          Uptime Bonus:
                        </span>{" "}
                        If you keep your node running really well (90% uptime or
                        higher), you get an extra bonus. Think of it like a
                        "perfect attendance" award at work.
                      </div>
                    </li>
                  )}
                  <li className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-orange-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-white font-semibold">
                        Referral Bonus:
                      </span>{" "}
                      When you invite friends to join, you automatically earn{" "}
                      {referralBonus}% of whatever they earn. It's like getting
                      a commission for recommending the platform!
                    </div>
                  </li>
                </ul>
              </div>

              <div className="bg-gradient-to-r from-[#F0B90B]/10 to-transparent border-l-4 border-[#F0B90B] p-4 rounded">
                <p className="text-sm text-gray-300">
                  <span className="font-semibold text-[#F0B90B]">
                    Important:
                  </span>{" "}
                  Your IGP resets to zero every 24 hours after payouts, but
                  don't worry - your lifetime total is tracked on the homepage
                  under "All-Time Achievements" so you can see your progress!
                </p>
              </div>
            </div>
          </section>

          {/* The Math Made Simple */}
          <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                <Calculator className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">
                The Math Made Simple
              </h3>
            </div>

            <p className="text-gray-400 mb-6 leading-relaxed">
              Don't worry, you don't need to calculate anything yourself - the
              system does it automatically. But here's how it works if you're
              curious:
            </p>

            <div className="space-y-6">
              {/* Example Scenario */}
              <div className="bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/30 rounded-xl p-6">
                <h4 className="text-xl font-semibold mb-4 text-blue-400">
                  📊 Real Example: Let's Walk Through It
                </h4>
                <div className="space-y-4 text-gray-300">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="font-bold text-blue-400">1</span>
                    </div>
                    <div>
                      <p className="font-semibold text-white mb-1">
                        Your node runs for 24 hours straight (perfect!)
                      </p>
                      <p className="text-sm text-gray-400">
                        That's 2,880 checks (30-second intervals). At{" "}
                        {(basePPH / 120).toFixed(4)} IGP per check ={" "}
                        <span className="text-[#F0B90B] font-semibold">
                          {basePPH * 24} IGP earned
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="font-bold text-blue-400">2</span>
                    </div>
                    <div>
                      <p className="font-semibold text-white mb-1">
                        You're a BASIC subscriber (+{subscriptionBoost}% boost)
                      </p>
                      <p className="text-sm text-gray-400">
                        {basePPH * 24} IGP × 1.05 ={" "}
                        <span className="text-[#F0B90B] font-semibold">
                          {(basePPH * 24 * 1.05).toFixed(2)} IGP
                        </span>
                      </p>
                    </div>
                  </div>

                  {uptimeBonusEnabled && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="font-bold text-blue-400">3</span>
                      </div>
                      <div>
                        <p className="font-semibold text-white mb-1">
                          You maintained 95% uptime (uptime bonus!)
                        </p>
                        <p className="text-sm text-gray-400">
                          Extra bonus: {(basePPH * 24 * 0.95 * 0.1).toFixed(2)}{" "}
                          IGP
                        </p>
                        <p className="text-sm text-gray-400 mt-1">
                          Your total:{" "}
                          <span className="text-[#F0B90B] font-semibold">
                            {(
                              basePPH * 24 * 1.05 +
                              basePPH * 24 * 0.95 * 0.1
                            ).toFixed(2)}{" "}
                            IGP
                          </span>
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="font-bold text-blue-400">4</span>
                    </div>
                    <div>
                      <p className="font-semibold text-white mb-1">
                        Everyone in the network earned 1,000 IGP total
                      </p>
                      <p className="text-sm text-gray-400">
                        Your{" "}
                        {(
                          basePPH * 24 * 1.05 +
                          basePPH * 24 * 0.95 * 0.1
                        ).toFixed(2)}{" "}
                        IGP ÷ 1,000 total ={" "}
                        <span className="text-[#F0B90B] font-semibold">
                          {(
                            ((basePPH * 24 * 1.05 + basePPH * 24 * 0.95 * 0.1) /
                              1000) *
                            100
                          ).toFixed(2)}
                          % of the pool
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="font-bold text-green-400">💰</span>
                    </div>
                    <div>
                      <p className="font-semibold text-white mb-1">
                        The daily pool has 500 ITC
                      </p>
                      <p className="text-sm text-gray-400">
                        500 ITC ×{" "}
                        {(
                          ((basePPH * 24 * 1.05 + basePPH * 24 * 0.95 * 0.1) /
                            1000) *
                          100
                        ).toFixed(2)}
                        % ={" "}
                        <span className="text-green-400 font-bold text-lg">
                          {(
                            ((basePPH * 24 * 1.05 + basePPH * 24 * 0.95 * 0.1) /
                              1000) *
                            500
                          ).toFixed(2)}{" "}
                          ITC EARNED! 🎉
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Key Takeaway */}
              <div className="bg-gradient-to-r from-[#F0B90B]/10 to-transparent border-l-4 border-[#F0B90B] p-4 rounded">
                <p className="font-semibold text-white mb-2">
                  🎯 The Key Takeaway:
                </p>
                <p className="text-gray-300 text-sm">
                  The more IGP you earn compared to everyone else, the bigger
                  your slice of the daily pie. It's competitive but fair -
                  everyone plays by the same rules!
                </p>
              </div>
            </div>
          </section>

          {/* Bonuses Explained */}
          <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                <Coins className="w-6 h-6 text-yellow-400" />
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">
                Bonuses Explained (Earning More)
              </h3>
            </div>

            <div className="space-y-6">
              {/* Subscription Boost */}
              <div className="bg-black/50 border border-gray-800 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-[#F0B90B]/10 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-[#F0B90B]" />
                  </div>
                  <h4 className="text-xl font-semibold">
                    Subscription Boost (up to +{subscriptionBoost}%)
                  </h4>
                </div>
                <p className="text-gray-400 mb-4 leading-relaxed">
                  Think of this like a gym membership - you pay a monthly fee
                  and get access to better equipment. With a subscription, every
                  single time you earn points, you get up to {subscriptionBoost}
                  % extra depending on your tier.
                </p>
                <div className="bg-gradient-to-r from-[#F0B90B]/10 to-transparent border border-[#F0B90B]/30 rounded-lg p-4">
                  <p className="text-sm text-gray-300">
                    <span className="font-semibold text-[#F0B90B]">
                      Example:
                    </span>{" "}
                    Without subscription: {basePPH.toFixed(2)} IGP per hour.
                    With subscription: {(basePPH * boostMultiplier).toFixed(2)}{" "}
                    IGP per hour. Over a full day, that's an extra{" "}
                    {(basePPH * 24 * (subscriptionBoost / 100)).toFixed(2)} IGP!
                  </p>
                </div>
              </div>

              {/* Uptime Bonus */}
              {uptimeBonusEnabled && (
                <div className="bg-black/50 border border-gray-800 rounded-xl p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-green-400" />
                    </div>
                    <h4 className="text-xl font-semibold">
                      Uptime Bonus (90%+ Required)
                    </h4>
                  </div>
                  <p className="text-gray-400 mb-4 leading-relaxed">
                    This is like a "reliability bonus" at work. If you show up
                    consistently and rarely miss your shift, you get extra pay.
                    Keep your node online at least 90% of the time to qualify.
                  </p>
                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                      <div className="text-2xl font-bold text-green-400 mb-1">
                        90% Uptime
                      </div>
                      <div className="text-sm text-gray-400">
                        Bonus: {((basePPH / 120) * 0.9 * 0.1).toFixed(4)} IGP
                        per check
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 italic">
                    💡 Tip: The higher your uptime percentage, the bigger the
                    bonus! Use auto-restart tools like systemd or pm2 to keep
                    your node running even if it crashes.
                  </p>
                </div>
              )}

              {/* Referral Bonus */}
              <div className="bg-black/50 border border-gray-800 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-orange-400" />
                  </div>
                  <h4 className="text-xl font-semibold">
                    Referral Bonus ({referralBonus}% of Referral Earnings)
                  </h4>
                </div>
                <p className="text-gray-400 mb-4 leading-relaxed">
                  This is passive income! When you invite someone using your
                  unique referral code and they start earning IGP, you
                  automatically get {referralBonus}% of whatever they earn -
                  forever. It's like royalties on a song you wrote.
                </p>
                <div className="bg-gradient-to-r from-orange-500/10 to-transparent border border-orange-500/30 rounded-lg p-4 mb-4">
                  <p className="text-sm text-gray-300 mb-2">
                    <span className="font-semibold text-orange-400">
                      Example:
                    </span>{" "}
                    Your friend Bob joins and earns 50 IGP today. You
                    automatically get {referralBonus}% ={" "}
                    {((50 * referralBonus) / 100).toFixed(2)} bonus IGP without
                    doing anything!
                  </p>
                  <p className="text-sm text-gray-400">
                    Refer 5 friends who each earn 50 IGP ={" "}
                    {((5 * 50 * referralBonus) / 100).toFixed(2)} bonus IGP per
                    day just from referrals.
                  </p>
                </div>
                <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                  <p className="text-sm text-purple-300">
                    <span className="font-semibold">
                      Premium Subscribers Get 2× Referral Bonus!
                    </span>{" "}
                    That means {referralBonus * 2}% instead of {referralBonus}%
                    - double the passive income!
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Subscription Tiers */}
          {!loading && tiers.length > 0 && (
            <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-purple-400" />
                </div>
                <h3 className="text-2xl md:text-3xl font-bold">
                  Subscription Tiers (Worth It?)
                </h3>
              </div>

              <p className="text-gray-400 mb-6 leading-relaxed">
                Think of subscriptions like upgrading from economy to business
                class. You pay a bit more, but you get extra perks that can
                actually make you more money in the long run.
              </p>

              <div className="grid md:grid-cols-3 gap-6 mb-6">
                {tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="bg-black/50 border border-gray-700 rounded-xl p-6 hover:border-[#F0B90B]/50 transition-colors"
                  >
                    <div className="text-center mb-6">
                      <div className="text-2xl font-bold mb-2">{tier.name}</div>
                      <div className="text-4xl font-bold text-[#F0B90B] mb-1">
                        ${tier.price}
                      </div>
                      <div className="text-sm text-gray-500">
                        for {tier.duration_days} days
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        (${(tier.price / tier.duration_days).toFixed(2)}/day)
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <div className="font-semibold text-white">
                            Run {tier.node_limit}{" "}
                            {tier.node_limit === 1 ? "Node" : "Nodes"}
                          </div>
                          <div className="text-xs text-gray-500">
                            More nodes = more earning power
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <div className="font-semibold text-white">
                            +{tier.points_boost_percentage}% IGP on Everything
                          </div>
                          <div className="text-xs text-gray-500">
                            Every check, every day, {subscriptionBoost}% more
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <div className="font-semibold text-white">
                            {tier.daily_airdrop_amount} ITC Daily Airdrop
                          </div>
                          <div className="text-xs text-gray-500">
                            Free coins every day (
                            {tier.daily_airdrop_amount * tier.duration_days} ITC
                            total)
                          </div>
                        </div>
                      </div>
                      {tier.priority_support && (
                        <div className="flex items-start gap-3">
                          <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <div className="font-semibold text-white">
                              Priority Support
                            </div>
                            <div className="text-xs text-gray-500">
                              Get help faster when you need it
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 pt-6 border-t border-gray-800">
                      <div className="text-sm text-gray-400 mb-2">
                        Quick ROI Check:
                      </div>
                      <div className="text-xs text-gray-500 leading-relaxed">
                        With {subscriptionBoost}% boost earning ~
                        {(basePPH * 24 * boostMultiplier).toFixed(0)} IGP/day +{" "}
                        {tier.daily_airdrop_amount} ITC airdrop, you could break
                        even faster than a free account!
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-gradient-to-r from-purple-500/10 to-transparent border-l-4 border-purple-400 p-4 rounded">
                <p className="text-sm text-gray-300">
                  <span className="font-semibold text-purple-400">
                    Pro Tip:
                  </span>{" "}
                  The daily airdrops alone can cover a good chunk of the
                  subscription cost. Combined with the {subscriptionBoost}%
                  boost and extra node slots, subscriptions often pay for
                  themselves if you're running nodes consistently!
                </p>
              </div>

              {/* Inline CTA after subscriptions */}
              <div className="mt-8 bg-gradient-to-r from-[#F0B90B]/10 to-purple-500/10 border border-[#F0B90B]/30 rounded-xl p-6 text-center">
                <h4 className="text-2xl font-bold mb-3 bg-gradient-to-r from-[#F0B90B] to-yellow-400 bg-clip-text text-transparent">
                  Ready to Maximize Your Earnings?
                </h4>
                <p className="text-gray-300 mb-4">
                  Compare all premium tiers and see which subscription fits your
                  goals
                </p>
                <button
                  onClick={() => router.push("/pricing")}
                  className="mining-btn px-8 py-4 inline-flex items-center gap-2 text-lg"
                >
                  <Award className="w-5 h-5" />
                  View Premium Tiers
                </button>
              </div>
            </section>
          )}

          {/* Common Questions */}
          <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <HelpCircle className="w-6 h-6 text-orange-400" />
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">
                Common Questions (Your Dad Might Ask)
              </h3>
            </div>

            <div className="space-y-4">
              <details className="bg-black/50 border border-gray-800 rounded-xl overflow-hidden group">
                <summary className="p-5 cursor-pointer font-semibold flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                  <span className="text-lg flex items-center gap-3">
                    <Laptop className="w-5 h-5 text-blue-400 flex-shrink-0" />
                    So what exactly am I running on my computer?
                  </span>
                  <span className="text-[#F0B90B] group-open:rotate-180 transition-transform text-2xl">
                    ▼
                  </span>
                </summary>
                <div className="p-5 pt-0 text-gray-400 leading-relaxed border-t border-gray-800">
                  <p className="mb-3">
                    You're running a program called a "node" - think of it like
                    a mini security guard for the Interchained blockchain. Your
                    computer helps verify transactions and keep the network
                    secure.
                  </p>
                  <p className="text-sm text-gray-500">
                    It's similar to how BitTorrent works if you've ever used
                    that - your computer contributes to a larger network, and in
                    return, you get paid for your contribution!
                  </p>
                </div>
              </details>

              <details className="bg-black/50 border border-gray-800 rounded-xl overflow-hidden group">
                <summary className="p-5 cursor-pointer font-semibold flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                  <span className="text-lg flex items-center gap-3">
                    <Cpu className="w-5 h-5 text-purple-400 flex-shrink-0" />
                    Will this use a lot of electricity or slow down my computer?
                  </span>
                  <span className="text-[#F0B90B] group-open:rotate-180 transition-transform text-2xl">
                    ▼
                  </span>
                </summary>
                <div className="p-5 pt-0 text-gray-400 leading-relaxed border-t border-gray-800">
                  <p className="mb-3">
                    Not really! Running an Interchained node is pretty
                    lightweight - it's like leaving your email open in the
                    background. The electricity cost is minimal (think a few
                    dollars a month at most).
                  </p>
                  <p className="text-sm text-gray-500">
                    Your computer won't be "mining" cryptocurrency (which uses
                    tons of power). It's just communicating with other nodes on
                    the network, which uses very little resources.
                  </p>
                </div>
              </details>

              <details className="bg-black/50 border border-gray-800 rounded-xl overflow-hidden group">
                <summary className="p-5 cursor-pointer font-semibold flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                  <span className="text-lg flex items-center gap-3">
                    <Wifi className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                    What happens if I turn off my computer or my internet goes
                    down?
                  </span>
                  <span className="text-[#F0B90B] group-open:rotate-180 transition-transform text-2xl">
                    ▼
                  </span>
                </summary>
                <div className="p-5 pt-0 text-gray-400 leading-relaxed border-t border-gray-800">
                  <p className="mb-3">
                    Your node will show as "OFFLINE" and you won't earn new IGP
                    during that time. But{" "}
                    <span className="text-white font-semibold">
                      the points you've already earned are safe
                    </span>{" "}
                    - they don't disappear!
                  </p>
                  <p className="mb-3">
                    Think of it like clocking out of work early - you still get
                    paid for the hours you worked, but you're not earning more
                    while you're gone.
                  </p>
                  <p className="text-sm text-gray-500">
                    Pro tip: Many operators use old laptops or cheap mini-PCs
                    that run 24/7. You can even set it up to auto-restart if it
                    crashes!
                  </p>
                </div>
              </details>

              <details className="bg-black/50 border border-gray-800 rounded-xl overflow-hidden group">
                <summary className="p-5 cursor-pointer font-semibold flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                  <span className="text-lg flex items-center gap-3">
                    <DollarSign className="w-5 h-5 text-green-400 flex-shrink-0" />
                    How much money can I realistically make?
                  </span>
                  <span className="text-[#F0B90B] group-open:rotate-180 transition-transform text-2xl">
                    ▼
                  </span>
                </summary>
                <div className="p-5 pt-0 text-gray-400 leading-relaxed border-t border-gray-800">
                  <p className="mb-3">
                    It depends on two main things:{" "}
                    <span className="text-white font-semibold">
                      (1) How much is in the daily pool
                    </span>{" "}
                    and{" "}
                    <span className="text-white font-semibold">
                      (2) How many other operators you're competing with
                    </span>
                    .
                  </p>
                  <p className="mb-3">
                    If there's 1,000 ITC in the pool and you earn 10% of the
                    total network IGP that day, you'd get 100 ITC. If ITC is
                    worth $1, that's $100 for that day. But if ITC is worth
                    $0.10, it's $10.
                  </p>
                  <p className="text-sm text-gray-500">
                    Check the ROI Calculator on the homepage - it uses real
                    network data to give you realistic estimates. Early
                    operators often earn more because there's less competition!
                  </p>
                </div>
              </details>

              <details className="bg-black/50 border border-gray-800 rounded-xl overflow-hidden group">
                <summary className="p-5 cursor-pointer font-semibold flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                  <span className="text-lg flex items-center gap-3">
                    <Scale className="w-5 h-5 text-yellow-400 flex-shrink-0" />
                    Is this legal? Sounds too good to be true...
                  </span>
                  <span className="text-[#F0B90B] group-open:rotate-180 transition-transform text-2xl">
                    ▼
                  </span>
                </summary>
                <div className="p-5 pt-0 text-gray-400 leading-relaxed border-t border-gray-800">
                  <p className="mb-3">
                    Yes, it's completely legal! You're providing a service
                    (securing the blockchain network) and getting compensated
                    for it. It's the same concept as Bitcoin mining, but instead
                    of solving complex math problems, you're just keeping a node
                    online.
                  </p>
                  <p className="text-sm text-gray-500">
                    This is how many blockchain networks incentivize people to
                    participate. The cryptocurrency you earn (ITC) is a real
                    digital asset that can be traded or held, just like Bitcoin
                    or any other crypto.
                  </p>
                </div>
              </details>

              <details className="bg-black/50 border border-gray-800 rounded-xl overflow-hidden group">
                <summary className="p-5 cursor-pointer font-semibold flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                  <span className="text-lg flex items-center gap-3">
                    <GraduationCap className="w-5 h-5 text-pink-400 flex-shrink-0" />
                    Do I need to be a computer expert to do this?
                  </span>
                  <span className="text-[#F0B90B] group-open:rotate-180 transition-transform text-2xl">
                    ▼
                  </span>
                </summary>
                <div className="p-5 pt-0 text-gray-400 leading-relaxed border-t border-gray-800">
                  <p className="mb-3">
                    Nope! If you can install a program on your computer (like
                    installing Microsoft Word or Chrome), you can set up a node.
                    The setup guide walks you through it step-by-step.
                  </p>
                  <p className="text-sm text-gray-500">
                    Once it's running, the node mostly takes care of itself. You
                    just check the dashboard occasionally to make sure
                    everything's working. It's really "set it and forget it."
                  </p>
                </div>
              </details>

              <details className="bg-black/50 border border-gray-800 rounded-xl overflow-hidden group">
                <summary className="p-5 cursor-pointer font-semibold flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                  <span className="text-lg flex items-center gap-3">
                    <Network className="w-5 h-5 text-orange-400 flex-shrink-0" />
                    What's this about referrals? Is this a pyramid scheme?
                  </span>
                  <span className="text-[#F0B90B] group-open:rotate-180 transition-transform text-2xl">
                    ▼
                  </span>
                </summary>
                <div className="p-5 pt-0 text-gray-400 leading-relaxed border-t border-gray-800">
                  <p className="mb-3">
                    Not at all! A pyramid scheme requires you to recruit people
                    to make money. Here,{" "}
                    <span className="text-white font-semibold">
                      you make money just by running your node
                    </span>{" "}
                    - referrals are completely optional.
                  </p>
                  <p className="mb-3">
                    The {referralBonus}% referral bonus is just a "thank you"
                    for bringing more people to the network. It comes from the
                    pool, not from your referral's earnings - they still get
                    100% of what they earned. You just get a small bonus on top.
                  </p>
                  <p className="text-sm text-gray-500">
                    Think of it like a cashback or affiliate program. You
                    recommend something you're already using, and if someone
                    joins through your link, you both benefit!
                  </p>
                </div>
              </details>

              <details className="bg-black/50 border border-gray-800 rounded-xl overflow-hidden group">
                <summary className="p-5 cursor-pointer font-semibold flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                  <span className="text-lg flex items-center gap-3">
                    <CalendarClock className="w-5 h-5 text-red-400 flex-shrink-0" />
                    When and how do I actually get paid?
                  </span>
                  <span className="text-[#F0B90B] group-open:rotate-180 transition-transform text-2xl">
                    ▼
                  </span>
                </summary>
                <div className="p-5 pt-0 text-gray-400 leading-relaxed border-t border-gray-800">
                  <p className="mb-3">
                    Payouts happen every 24 hours. The ITC you earn is sent
                    directly to your cryptocurrency wallet (you'll provide the
                    address in your dashboard).
                  </p>
                  <p className="mb-3">
                    After each payout, your IGP resets to zero and you start
                    earning fresh points for the next cycle. Your lifetime
                    earnings are tracked on the homepage so you can see your
                    total progress!
                  </p>
                  <p className="text-sm text-gray-500">
                    If you don't have a cryptocurrency wallet yet, there are
                    lots of free options like Exodus, Trust Wallet, or Coinbase.
                    The setup guide explains this!
                  </p>
                </div>
              </details>
            </div>
          </section>

          {/* Quick Tips */}
          <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">
                Quick Tips to Maximize Earnings
              </h3>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-black/50 border border-gray-800 rounded-xl p-5 hover:border-green-500/50 transition-colors">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      Keep It Running 24/7
                    </h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      The more time your node is online, the more IGP you earn.
                      Use an old laptop or cheap device that can stay powered on
                      all the time. Set up auto-restart so it recovers from
                      crashes.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-5 hover:border-green-500/50 transition-colors">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      Get a Subscription
                    </h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      The {subscriptionBoost}% boost adds up over time, and the
                      daily airdrops can cover a big chunk of the cost. If
                      you're serious about earning, a subscription often pays
                      for itself!
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-5 hover:border-green-500/50 transition-colors">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      Maintain High Uptime
                    </h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      Aim for 95%+ uptime to get the maximum uptime bonus. Use a
                      reliable internet connection and set up monitoring to
                      alert you if your node goes down.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-5 hover:border-green-500/50 transition-colors">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      Share Your Referral Code
                    </h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      Tell friends, post it online, share it wherever. Every
                      referral = passive income. The {referralBonus}% adds up,
                      especially if you get several active referrals!
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-5 hover:border-green-500/50 transition-colors">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      Run Multiple Nodes
                    </h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      If your subscription tier allows it, run multiple nodes on
                      different devices or ports. Each one earns independently,
                      multiplying your total IGP!
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-5 hover:border-green-500/50 transition-colors">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">Join Early</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      Early operators often earn more because there's less
                      competition for the pool. The sooner you start, the bigger
                      your historical totals will grow!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main CTA Section */}
          <div className="bg-gradient-to-r from-[#F0B90B]/20 via-yellow-500/10 to-[#F0B90B]/20 border-2 border-[#F0B90B]/40 rounded-2xl p-8 md:p-10 text-center relative overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#F0B90B]/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-3xl"></div>

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0B90B]/20 border border-[#F0B90B]/40 rounded-full mb-4">
                <Rocket className="w-4 h-4 text-[#F0B90B]" />
                <span className="text-sm font-semibold text-[#F0B90B]">
                  Start Earning Today
                </span>
              </div>

              <h3 className="text-3xl md:text-4xl font-bold mb-4 bg-gradient-to-r from-[#F0B90B] to-yellow-400 bg-clip-text text-transparent">
                Ready to Join the Network?
              </h3>
              <p className="text-lg text-gray-300 mb-8 max-w-2xl mx-auto">
                Set up your node in{" "}
                <strong className="text-white">15 minutes</strong>, start
                earning IGP immediately, and join the elite operators securing
                the Interchained blockchain.
              </p>

              <div className="flex flex-wrap gap-4 justify-center mb-6">
                <button
                  onClick={() => router.push("/docs/node-setup")}
                  className="mining-btn px-8 py-4 inline-flex items-center gap-2 text-lg"
                >
                  <BookOpen className="w-5 h-5" />
                  Read Setup Guide
                </button>
                <button
                  onClick={() => router.push("/pricing")}
                  className="mining-btn-secondary px-8 py-4 inline-flex items-center gap-2 text-lg"
                >
                  <Award className="w-5 h-5" />
                  View Premium Tiers
                </button>
                <button
                  onClick={() => {
                    router.push("/");
                    setTimeout(() => {
                      document
                        .getElementById("calculator")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }, 100);
                  }}
                  className="mining-btn-secondary px-8 py-4 inline-flex items-center gap-2 text-lg"
                >
                  <Calculator className="w-5 h-5" />
                  Calculate ROI
                </button>
              </div>

              <p className="text-sm text-gray-500 mt-6">
                Questions? Check the FAQ above or join our{" "}
                <a
                  href="https://t.me/Interchained"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F0B90B] hover:underline"
                >
                  Telegram community
                </a>{" "}
                for live support!
              </p>
            </div>
          </div>
        </div>

        {/* Node Setup Documentation */}
        <div className="mt-12 pt-12 border-t border-gray-800">
          <section className="bg-gradient-to-br from-gray-900/50 to-black border border-gray-800 rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-[#F0B90B]/10 flex items-center justify-center">
                <Laptop className="w-6 h-6 text-[#F0B90B]" />
              </div>
              <h3 className="text-2xl md:text-3xl font-bold">
                Node Setup Guide
              </h3>
            </div>

            <p className="text-lg text-gray-300 leading-relaxed mb-6">
              Complete step-by-step instructions for running an Interchained
              node on Windows or Linux. Follow these guides to get your node
              online and start earning!
            </p>

            {/* Tabs for Windows/Linux */}
            <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-xl border border-gray-700/40 backdrop-blur-sm overflow-hidden mb-6">
              <div className="flex border-b border-gray-700/40" role="tablist">
                <button
                  onClick={() => setActiveOsTab("windows")}
                  className={`flex-1 px-4 py-3 font-semibold text-sm md:text-base transition-all ${
                    activeOsTab === "windows"
                      ? "bg-yellow-400/10 text-yellow-400 border-b-2 border-yellow-400"
                      : "bg-transparent text-gray-400 hover:text-gray-200 border-b-2 border-transparent hover:border-gray-600"
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Cpu className="w-4 h-4" />
                    <span>Windows</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveOsTab("linux")}
                  className={`flex-1 px-4 py-3 font-semibold text-sm md:text-base transition-all ${
                    activeOsTab === "linux"
                      ? "bg-yellow-400/10 text-yellow-400 border-b-2 border-yellow-400"
                      : "bg-transparent text-gray-400 hover:text-gray-200 border-b-2 border-transparent hover:border-gray-600"
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Network className="w-4 h-4" />
                    <span>Linux</span>
                  </div>
                </button>
              </div>

              <div className="p-6 md:p-8">
                {activeOsTab === "windows" && (
                  <div className="max-w-prose mx-auto space-y-8">
                    {/* Windows Instructions */}
                    <div className="flex gap-4">
                      <div className="flex-shrink-0">
                        <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-yellow-400/20 text-yellow-400 font-bold">
                          1
                        </span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-xl font-bold text-white mb-3">
                          Download the Binary
                        </h4>
                        <p className="text-gray-300 mb-4 leading-relaxed">
                          Download the latest Windows node executable from the
                          official GitHub releases:
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3">
                          <a
                            href="https://github.com/interchained/interchained/releases/download/genesis/interchained-genesis-win64.zip"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-semibold rounded-lg hover:shadow-lg transition-all no-underline"
                          >
                            <svg
                              className="w-3 h-3 md:w-2.5 md:h-2.5 flex-shrink-0 fixed-svg"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              strokeWidth={2.5}
                              style={{
                                maxWidth: "125px", // ✅ string because it includes 'px'
                              }}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                              />
                            </svg>
                            Download Windows Binary
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="flex-shrink-0">
                        <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-yellow-400/20 text-yellow-400 font-bold">
                          2
                        </span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-xl font-bold text-white mb-3">
                          Extract the Archive
                        </h4>
                        <p className="text-gray-300 leading-relaxed">
                          Right-click the downloaded{" "}
                          <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400">
                            .zip
                          </code>{" "}
                          file and select <strong>"Extract All..."</strong> to
                          unzip the contents.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="flex-shrink-0">
                        <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-yellow-400/20 text-yellow-400 font-bold">
                          3
                        </span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-xl font-bold text-white mb-3">
                          Start the Daemon
                        </h4>
                        <p className="text-gray-300 mb-3 leading-relaxed">
                          Open the extracted folder and double-click{" "}
                          <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400">
                            interchainedd.exe
                          </code>{" "}
                          to start the daemon.
                        </p>
                        <div className="bg-gray-900/80 rounded-lg p-4 border border-gray-800 overflow-x-auto">
                          <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400">
                            interchainedd.exe
                            -addnode=seed.interchained.org:17101
                          </code>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 bg-green-500/10 border border-green-500/30 rounded-lg">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="text-green-400 font-semibold mb-1">
                            Ready to Earn
                          </h4>
                          <p className="text-gray-300 text-sm">
                            Your Windows node is now live! Monitor the console
                            for block synchronization.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeOsTab === "linux" && (
                  <>
                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg mb-6">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="text-yellow-400 font-semibold mb-1">
                            Recommended Environment
                          </h4>
                          <p className="text-gray-300 text-sm">
                            Ubuntu 22.04 LTS or similar Debian-based
                            distributions with root/sudo access.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="max-w-prose mx-auto space-y-8">
                      <div className="flex gap-4">
                        <div className="flex-shrink-0">
                          <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-yellow-400/20 text-yellow-400 font-bold">
                            1
                          </span>
                        </div>
                        <div className="flex-1">
                          <h4 className="text-xl font-bold text-white mb-3">
                            Install System Dependencies
                          </h4>
                          <div className="bg-gray-900/80 rounded-lg p-4 border border-gray-800 overflow-x-auto">
                            <pre className="text-green-400 font-mono text-xs whitespace-pre">{`sudo apt update && sudo apt install -y software-properties-common
sudo add-apt-repository -y ppa:ubuntu-toolchain-r/test
sudo apt update
sudo apt install -y gcc-13 g++-13 build-essential \\
  automake libtool pkg-config git libevent-dev \\
  libzmq3-dev libssl-dev libboost-all-dev \\
  libdb5.3-dev libdb5.3++-dev libprotobuf-dev \\
  protobuf-compiler libqrencode-dev`}</pre>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-4">
                        <div className="flex-shrink-0">
                          <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-yellow-400/20 text-yellow-400 font-bold">
                            2
                          </span>
                        </div>
                        <div className="flex-1">
                          <h4 className="text-xl font-bold text-white mb-3">
                            Clone & Build
                          </h4>
                          <div className="bg-gray-900/80 rounded-lg p-4 border border-gray-800 overflow-x-auto">
                            <pre className="text-green-400 font-mono text-xs whitespace-pre">{`git clone https://github.com/interchained/interchained.git
cd interchained
./autogen.sh
./configure --enable-wallet --without-gui
make -j$(nproc)`}</pre>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-4">
                        <div className="flex-shrink-0">
                          <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-yellow-400/20 text-yellow-400 font-bold">
                            3
                          </span>
                        </div>
                        <div className="flex-1">
                          <h4 className="text-xl font-bold text-white mb-3">
                            Start the Node
                          </h4>
                          <div className="bg-gray-900/80 rounded-lg p-4 border border-gray-800 overflow-x-auto">
                            <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400">
                              ./src/interchainedd -daemon
                              -addnode=seed.interchained.org:17101
                            </code>
                          </div>
                        </div>
                      </div>

                      <div className="p-5 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <div className="flex items-start gap-3">
                          <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <h4 className="text-green-400 font-semibold mb-1">
                              Node Successfully Deployed
                            </h4>
                            <p className="text-gray-300 text-sm">
                              Your Linux node is running! Check sync status
                              with:{" "}
                              <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400">
                                ./src/interchained-cli getblockchaininfo
                              </code>
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Best Practices */}
            <div className="mt-8 grid md:grid-cols-2 gap-4">
              <div className="bg-black/50 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <Shield className="w-6 h-6 text-yellow-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      One Node Per Port
                    </h4>
                    <p className="text-sm text-gray-400">
                      Each node must run on a unique domain or port. Never
                      register the same endpoint multiple times.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <Zap className="w-6 h-6 text-blue-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      Maximize Uptime
                    </h4>
                    <p className="text-sm text-gray-400">
                      Use systemd, pm2, or screen to keep your node running
                      24/7. High uptime = more rewards!
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <Activity className="w-6 h-6 text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      Monitor Daily
                    </h4>
                    <p className="text-sm text-gray-400">
                      Check your dashboard to ensure your node shows "ONLINE"
                      and is earning points.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <Wifi className="w-6 h-6 text-purple-400 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">
                      Firewall Setup
                    </h4>
                    <p className="text-sm text-gray-400">
                      Open port 17101 in your firewall for optimal P2P
                      connections.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Resources */}
            <div className="mt-8 text-center">
              <a
                href="https://github.com/interchained/interchained/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-semibold rounded-lg hover:shadow-lg transition-all no-underline"
              >
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
                View ITC Source Code on GitHub
              </a>
            </div>
          </section>
        </div>
      </div>

      <Footer />

      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div
        className="md:hidden"
        style={{ height: "130px", minHeight: "130px", visibility: "hidden" }}
        aria-hidden="true"
      >
        ⚡ Powered by Interchained
      </div>

      <MobileBottomNav />
    </div>
  );
}
