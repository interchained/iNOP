'use client';

import Link from 'next/link';
import { ArrowLeft, Shield, AlertTriangle } from 'lucide-react';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import ThemeToggle from '../../components/ThemeToggle';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black relative">
      <AnimatedPatternBackground />
      {/* Navigation Header */}
      <div className="border-b border-gray-800/50 backdrop-blur-sm sticky top-0 z-50 bg-black/80">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <Link href="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-yellow-400 transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 border-2 border-yellow-500/40 mb-6"
            style={{ boxShadow: '0 0 40px rgba(240, 185, 11, 0.3)' }}>
            <Shield className="w-10 h-10 text-yellow-400" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-transparent bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 bg-clip-text mb-4">
            Terms of Service
          </h1>
          <p className="text-gray-400 text-lg">
            Last Updated: October 22, 2025
          </p>
        </div>

        {/* Tax Disclaimer Alert */}
        <div className="mb-8 p-6 rounded-xl bg-gradient-to-br from-yellow-500/10 to-red-500/10 border-2 border-yellow-500/30">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-8 h-8 text-yellow-400 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-bold text-yellow-400 mb-2">Important Tax Notice</h3>
              <p className="text-gray-300 mb-3">
                <strong>YOU ARE SOLELY RESPONSIBLE FOR ALL TAXES.</strong> This platform does not collect, withhold, report, or remit any taxes on your behalf. All rewards, referral bonuses, and subscription benefits may constitute taxable income in your jurisdiction.
              </p>
              <p className="text-gray-400 text-sm">
                You must consult with a qualified tax professional and comply with all applicable tax laws in your country, state, or local jurisdiction. Cryptocurrency transactions may trigger tax obligations including but not limited to income tax, capital gains tax, and value-added tax (VAT).
              </p>
            </div>
          </div>
        </div>

        {/* Terms Content */}
        <div className="prose prose-invert prose-yellow max-w-none">
          <div className="space-y-8 text-gray-300">
            
            {/* Section 1 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">1.</span> Acceptance of Terms
              </h2>
              <p className="mb-3">
                By accessing or using the Interchained Node Operators Protocol ("the Platform"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you may not access or use the Platform.
              </p>
              <p>
                These Terms constitute a legally binding agreement between you and the Platform operators. We reserve the right to modify these Terms at any time, and such modifications will be effective immediately upon posting.
              </p>
            </section>

            {/* Section 2 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">2.</span> Eligibility & Account Security
              </h2>
              <p className="mb-3">
                You must be at least 18 years old and legally capable of entering into binding contracts to use this Platform. By registering, you represent and warrant that:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-3">
                <li>You are of legal age in your jurisdiction</li>
                <li>You are not located in a jurisdiction where cryptocurrency services are prohibited</li>
                <li>You will maintain the security and confidentiality of your account credentials</li>
                <li>You will enable and maintain two-factor authentication (2FA) where required</li>
                <li>You are solely responsible for all activities conducted through your account</li>
              </ul>
            </section>

            {/* Section 3 - Tax Responsibilities */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-yellow-500/20">
              <h2 className="text-2xl font-bold text-yellow-400 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6" />
                3. Tax Responsibilities & Reporting
              </h2>
              <p className="mb-3 font-semibold text-white">
                YOU ARE SOLELY AND EXCLUSIVELY RESPONSIBLE FOR ALL TAX OBLIGATIONS ARISING FROM YOUR USE OF THIS PLATFORM.
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-3">
                <li><strong>No Tax Collection:</strong> The Platform does NOT collect, withhold, report, or remit any taxes on your behalf.</li>
                <li><strong>Taxable Events:</strong> Rewards, referral bonuses, subscription airdrops, and node operation payments may constitute taxable income.</li>
                <li><strong>Jurisdiction Compliance:</strong> You must determine your tax obligations under the laws of your country, state, and local jurisdiction.</li>
                <li><strong>Professional Advice:</strong> You are strongly encouraged to consult with qualified tax, legal, and accounting professionals.</li>
                <li><strong>Record Keeping:</strong> You are responsible for maintaining accurate records of all transactions for tax reporting purposes.</li>
                <li><strong>No Tax Advice:</strong> Nothing on this Platform constitutes tax, legal, or financial advice.</li>
              </ul>
              <p className="text-sm text-gray-400 mt-4 p-4 bg-black/30 rounded-lg border border-gray-700/50">
                <strong>Examples of potentially taxable events include but are not limited to:</strong> receiving ITC rewards from the pool, earning referral bonuses, claiming daily airdrops, staking or unstaking, converting between cryptocurrencies, and disposing of digital assets.
              </p>
            </section>

            {/* Section 4 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">4.</span> Node Operations & Monitoring
              </h2>
              <p className="mb-3">
                By registering a node on the Platform, you acknowledge and agree that:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>You are responsible for maintaining your node's uptime, performance, and compliance with network protocols</li>
                <li>Node performance is monitored via P2P health checks conducted approximately every 30 seconds</li>
                <li>Rewards are distributed based on weighted performance metrics and uptime ratios</li>
                <li>Flagged, offline, or non-compliant nodes may be excluded from reward distribution</li>
                <li>The Platform reserves the right to remove nodes that violate network rules or these Terms</li>
                <li>Node operators are responsible for all costs associated with running and maintaining their infrastructure</li>
              </ul>
            </section>

            {/* Section 5 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">5.</span> Reward Pool & Payouts
              </h2>
              <p className="mb-3">
                The Platform operates a shared reward pool with the following terms:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-3">
                <li>Rewards are calculated based on node performance points accumulated over each 24-hour cycle</li>
                <li>Distribution is proportional to your share of total network points</li>
                <li>Referrers earn a 10% bonus on their referrals' newly earned points</li>
                <li>Payouts are processed via PSBT (Partially Signed Bitcoin Transactions) requiring administrator approval</li>
                <li>Payout frequency, minimums, and processing times are at the Platform's discretion</li>
                <li>Unclaimed rewards or rewards from flagged accounts may be returned to the pool</li>
              </ul>
              <p className="text-sm text-yellow-400/80 italic">
                Rewards are not guaranteed and depend on pool balance, network performance, and administrative decisions. Past performance does not guarantee future rewards.
              </p>
            </section>

            {/* Section 6 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">6.</span> Subscription Tiers & Payments
              </h2>
              <p className="mb-3">
                Premium subscriptions (BASIC, VIP, ELITE) are available via cryptocurrency payments processed through NowPayments:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-3">
                <li>Subscriptions provide performance point multipliers, daily airdrops, and priority support</li>
                <li>Payments are non-refundable once processed on the blockchain</li>
                <li>Subscription benefits activate upon payment confirmation (typically 1-6 confirmations)</li>
                <li>Benefits expire at the end of the subscription period unless renewed</li>
                <li>The Platform reserves the right to modify subscription pricing and benefits with notice</li>
                <li>Payment issues, blockchain delays, or incorrect wallet addresses are your responsibility</li>
              </ul>
            </section>

            {/* Section 7 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">7.</span> Referral Program
              </h2>
              <p className="mb-3">
                The Platform operates an invitation-based referral system:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Referrers receive a unique invite code to share with new users</li>
                <li>Referrers earn 10% of new points earned by their referrals each cycle</li>
                <li>Referral bonuses do not reduce the referred user's rewards</li>
                <li>Public subscribers without an invite code are assigned to the platform administrator</li>
                <li>Abuse of the referral system (fake accounts, manipulation) will result in account termination</li>
                <li>Referral bonuses are subject to the same payout terms as standard rewards</li>
              </ul>
            </section>

            {/* Section 8 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">8.</span> Prohibited Activities
              </h2>
              <p className="mb-3">
                You agree NOT to:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Manipulate node metrics, spoof P2P responses, or falsify performance data</li>
                <li>Create multiple accounts to exploit rewards or referral bonuses</li>
                <li>Attempt to gain unauthorized access to other accounts, nodes, or system infrastructure</li>
                <li>Use bots, scripts, or automated tools to abuse platform features</li>
                <li>Engage in market manipulation, wash trading, or fraudulent transactions</li>
                <li>Violate any applicable laws, regulations, or third-party rights</li>
                <li>Interfere with platform operations, security measures, or network stability</li>
              </ul>
            </section>

            {/* Section 9 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">9.</span> Disclaimers & Limitation of Liability
              </h2>
              <p className="mb-3 uppercase font-semibold text-white">
                THE PLATFORM IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND.
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-3">
                <li>We do not guarantee uptime, reward availability, or uninterrupted service</li>
                <li>Blockchain networks, node operations, and cryptocurrency markets involve significant risk</li>
                <li>You may lose funds due to market volatility, network issues, or operational failures</li>
                <li>We are not liable for lost rewards, missed payouts, or third-party service failures</li>
                <li>You use the Platform at your own risk and accept all associated risks</li>
              </ul>
              <p className="text-sm text-gray-400 p-4 bg-black/30 rounded-lg border border-gray-700/50 mt-4">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, THE PLATFORM AND ITS OPERATORS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM YOUR USE OF THE PLATFORM.
              </p>
            </section>

            {/* Section 10 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">10.</span> Termination & Account Suspension
              </h2>
              <p className="mb-3">
                We reserve the right to suspend, restrict, or terminate your account at any time for:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Violation of these Terms or platform policies</li>
                <li>Fraudulent activity, abuse, or manipulation</li>
                <li>Legal or regulatory requirements</li>
                <li>Extended inactivity or abandoned accounts</li>
                <li>Any reason at our sole discretion</li>
              </ul>
            </section>

            {/* Section 11 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">11.</span> Governing Law & Dispute Resolution
              </h2>
              <p className="mb-3">
                These Terms shall be governed by and construed in accordance with the laws of the jurisdiction where the Platform operators are located, without regard to conflict of law principles.
              </p>
              <p>
                Any disputes arising from these Terms or your use of the Platform shall be resolved through binding arbitration in accordance with the rules of the applicable arbitration association.
              </p>
            </section>

            {/* Section 12 */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">12.</span> Contact & Support
              </h2>
              <p className="mb-3">
                For questions about these Terms or platform operations, please contact our support team through the platform's built-in support system or via the designated support channels.
              </p>
              <p className="text-sm text-gray-400">
                VIP and ELITE subscribers receive priority support with faster response times.
              </p>
            </section>

          </div>
        </div>

        {/* Footer Navigation */}
        <div className="mt-12 pt-8 border-t border-gray-800/50">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="flex gap-3 flex-wrap justify-center">
              <Link href="/privacy" className="mining-btn-secondary px-6 py-2 flex items-center gap-2">
                Privacy Policy
              </Link>
              <Link href="/" className="mining-btn-secondary px-6 py-2 flex items-center gap-2">
                <span>🏠</span>
                Back to Home
              </Link>
            </div>
            <ThemeToggle variant="footer" />
          </div>
        </div>
      </div>
    </div>
  );
}
