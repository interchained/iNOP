'use client';

import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Lock, Eye, Database, UserX } from 'lucide-react';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import ThemeToggle from '../../components/ThemeToggle';

export default function PrivacyPolicy() {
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
      <div className="max-w-5xl mx-auto px-4 py-12 relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 border-2 border-yellow-500/40 mb-6"
            style={{ boxShadow: '0 0 40px rgba(240, 185, 11, 0.3)' }}>
            <ShieldCheck className="w-10 h-10 text-yellow-400" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-transparent bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 bg-clip-text mb-4">
            Privacy Policy
          </h1>
          <p className="text-gray-400 text-lg">
            Last Updated: October 22, 2025
          </p>
        </div>

        {/* Privacy Content */}
        <div className="prose prose-invert prose-yellow max-w-none">
          <div className="space-y-8 text-gray-300">

            {/* Introduction */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4">Introduction</h2>
              <p className="mb-3">
                The Interchained Node Operators Protocol ("we," "us," or "the Platform") is committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your data when you use our Platform.
              </p>
              <p>
                By using the Platform, you consent to the data practices described in this policy. If you do not agree with this policy, please do not use the Platform.
              </p>
            </section>

            {/* Section 1 - Data Collection */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Database className="w-6 h-6 text-yellow-400" />
                1. Information We Collect
              </h2>
              
              <h3 className="text-xl font-semibold text-yellow-400 mb-3 mt-6">1.1 Account Information</h3>
              <p className="mb-3">When you register for an account, we collect:</p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>Username:</strong> Your chosen display name</li>
                <li><strong>Email Address:</strong> For account recovery and important notifications</li>
                <li><strong>Password:</strong> Encrypted and hashed using industry-standard algorithms (bcrypt)</li>
                <li><strong>Role:</strong> User role assignment (operator, moderator, super_admin)</li>
                <li><strong>Referral Code:</strong> If you registered via invitation</li>
                <li><strong>Two-Factor Authentication (2FA):</strong> TOTP secret if you enable 2FA</li>
              </ul>

              <h3 className="text-xl font-semibold text-yellow-400 mb-3 mt-6">1.2 Node Information</h3>
              <p className="mb-3">When you register a blockchain node, we collect:</p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>IP Address & Port:</strong> Your node's network location for P2P monitoring</li>
                <li><strong>Node Label:</strong> Custom name you assign to your node</li>
                <li><strong>Performance Metrics:</strong> Uptime, latency, handshake success/failure data</li>
                <li><strong>Blockchain Data:</strong> Block height, protocol version, network identifier</li>
                <li><strong>Payout Address:</strong> Cryptocurrency wallet address for receiving rewards</li>
              </ul>

              <h3 className="text-xl font-semibold text-yellow-400 mb-3 mt-6">1.3 Payment & Subscription Data</h3>
              <p className="mb-3">For subscription purchases, we collect:</p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>Transaction IDs:</strong> NowPayments order and payment IDs</li>
                <li><strong>Payment Status:</strong> Confirmation status and blockchain confirmations</li>
                <li><strong>Subscription Tier:</strong> BASIC, VIP, or ELITE tier selection</li>
                <li>We do NOT store your cryptocurrency wallet private keys or seed phrases</li>
                <li>Payment processing is handled by NowPayments (third-party processor)</li>
              </ul>

              <h3 className="text-xl font-semibold text-yellow-400 mb-3 mt-6">1.4 Usage & Analytics Data</h3>
              <p className="mb-3">We automatically collect certain technical information:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Login timestamps and session duration</li>
                <li>IP addresses (for security and fraud prevention)</li>
                <li>Browser type, device type, and operating system</li>
                <li>Feature usage patterns and dashboard interactions</li>
                <li>Error logs and performance metrics</li>
              </ul>
            </section>

            {/* Section 2 - How We Use Data */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Eye className="w-6 h-6 text-yellow-400" />
                2. How We Use Your Information
              </h2>
              <p className="mb-3">We use the collected data for the following purposes:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Account Management:</strong> Creating, maintaining, and securing your account</li>
                <li><strong>Node Monitoring:</strong> Performing P2P health checks and calculating performance metrics</li>
                <li><strong>Reward Distribution:</strong> Processing payouts based on your node's performance</li>
                <li><strong>Subscription Services:</strong> Activating premium features and processing payments</li>
                <li><strong>Communication:</strong> Sending account notifications, subscription confirmations, and platform updates</li>
                <li><strong>Security:</strong> Detecting fraud, preventing abuse, and enforcing our Terms of Service</li>
                <li><strong>Platform Improvement:</strong> Analyzing usage patterns to enhance features and user experience</li>
                <li><strong>Legal Compliance:</strong> Meeting regulatory requirements and responding to lawful requests</li>
              </ul>
            </section>

            {/* Section 3 - Data Sharing */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <UserX className="w-6 h-6 text-yellow-400" />
                3. Data Sharing & Disclosure
              </h2>
              <p className="mb-4 font-semibold text-white">
                We do NOT sell, rent, or trade your personal information to third parties.
              </p>
              <p className="mb-3">We may share your data only in the following limited circumstances:</p>
              
              <h3 className="text-lg font-semibold text-yellow-400 mb-2 mt-4">3.1 Service Providers</h3>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>NowPayments:</strong> Cryptocurrency payment processing for subscriptions</li>
                <li><strong>Email Service:</strong> SMTP providers for sending notifications (if configured)</li>
                <li><strong>Infrastructure Providers:</strong> Hosting and database services (Redis, cloud providers)</li>
              </ul>

              <h3 className="text-lg font-semibold text-yellow-400 mb-2 mt-4">3.2 Legal Requirements</h3>
              <p className="mb-3">We may disclose your information if required by law, such as:</p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li>To comply with legal obligations, court orders, or government requests</li>
                <li>To enforce our Terms of Service and protect our legal rights</li>
                <li>To prevent fraud, security threats, or illegal activities</li>
                <li>To protect the safety of users or the public</li>
              </ul>

              <h3 className="text-lg font-semibold text-yellow-400 mb-2 mt-4">3.3 Public Information</h3>
              <p className="mb-3">The following information may be publicly visible:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Network statistics (total nodes, active nodes, pool balance) - aggregated and anonymized</li>
                <li>Public leaderboards or rankings (if implemented) - may show usernames</li>
                <li>Blockchain transactions (payouts) - visible on the public Interchained blockchain</li>
              </ul>
            </section>

            {/* Section 4 - Data Security */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Lock className="w-6 h-6 text-yellow-400" />
                4. Data Security
              </h2>
              <p className="mb-3">
                We implement industry-standard security measures to protect your data:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>Encryption:</strong> Passwords are hashed using bcrypt; JWTs are signed and verified</li>
                <li><strong>Access Control:</strong> Role-based permissions limit access to sensitive operations</li>
                <li><strong>Two-Factor Authentication:</strong> Optional 2FA adds an extra layer of account security</li>
                <li><strong>Secure Transmission:</strong> HTTPS/TLS encryption for data in transit (production deployment)</li>
                <li><strong>Data Minimization:</strong> We only collect data necessary for platform operations</li>
                <li><strong>Regular Audits:</strong> Ongoing monitoring for security vulnerabilities and unauthorized access</li>
              </ul>
              <p className="text-sm text-gray-400 p-4 bg-black/30 rounded-lg border border-gray-700/50 mt-4">
                <strong>Important:</strong> While we take reasonable precautions, no method of electronic storage or transmission is 100% secure. You are responsible for maintaining the confidentiality of your account credentials and enabling 2FA.
              </p>
            </section>

            {/* Section 5 - Data Retention */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">5.</span> Data Retention
              </h2>
              <p className="mb-3">
                We retain your personal information for as long as necessary to provide services and comply with legal obligations:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Active Accounts:</strong> Data is retained while your account remains active</li>
                <li><strong>Deleted Accounts:</strong> Data may be retained for up to 90 days after account deletion for backup and recovery purposes</li>
                <li><strong>Transaction Records:</strong> Financial and payout records may be retained for 7 years for tax and legal compliance</li>
                <li><strong>Security Logs:</strong> Access logs and security events may be retained for 1 year</li>
                <li><strong>Anonymized Data:</strong> Aggregated, anonymized analytics may be retained indefinitely</li>
              </ul>
            </section>

            {/* Section 6 - Your Rights */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">6.</span> Your Privacy Rights
              </h2>
              <p className="mb-3">
                Depending on your jurisdiction, you may have the following rights:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>Access:</strong> Request a copy of the personal data we hold about you</li>
                <li><strong>Correction:</strong> Update or correct inaccurate information in your account settings</li>
                <li><strong>Deletion:</strong> Request deletion of your account and associated data (subject to legal retention requirements)</li>
                <li><strong>Portability:</strong> Export your node data and transaction history</li>
                <li><strong>Opt-Out:</strong> Unsubscribe from marketing communications (transactional emails may still be sent)</li>
                <li><strong>Restrict Processing:</strong> Limit how we use your data in certain circumstances</li>
              </ul>
              <p className="text-sm text-gray-400">
                To exercise these rights, please contact us through the platform's support system. We will respond to requests within 30 days.
              </p>
            </section>

            {/* Section 7 - Cookies & Tracking */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">7.</span> Cookies & Local Storage
              </h2>
              <p className="mb-3">
                The Platform uses browser storage technologies to enhance your experience:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>Authentication Tokens:</strong> JWTs stored in localStorage to maintain your login session</li>
                <li><strong>Theme Preferences:</strong> Light/dark mode preference stored in localStorage</li>
                <li><strong>Service Worker Cache:</strong> PWA caching for offline functionality and faster load times</li>
                <li><strong>Session State:</strong> Temporary storage of UI state and user preferences</li>
              </ul>
              <p className="text-sm text-gray-400">
                You can clear this data at any time through your browser settings. Clearing authentication tokens will log you out.
              </p>
            </section>

            {/* Section 8 - Third-Party Services */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">8.</span> Third-Party Services
              </h2>
              <p className="mb-3">
                The Platform integrates with the following third-party services:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>NowPayments:</strong> Cryptocurrency payment processing - subject to NowPayments' privacy policy</li>
                <li><strong>Blockchain Explorers:</strong> Links to Interchained blockchain explorer for transaction verification</li>
                <li><strong>External Links:</strong> Links to third-party sites (e.g., interchained.org) are not covered by this policy</li>
              </ul>
              <p className="text-sm text-yellow-400/80 italic">
                We are not responsible for the privacy practices of third-party services. Please review their privacy policies before sharing information.
              </p>
            </section>

            {/* Section 9 - Children's Privacy */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">9.</span> Children's Privacy
              </h2>
              <p className="mb-3">
                The Platform is not intended for users under the age of 18. We do not knowingly collect personal information from children.
              </p>
              <p>
                If we become aware that a user is under 18, we will promptly delete their account and associated data. If you believe a child has provided us with personal information, please contact us immediately.
              </p>
            </section>

            {/* Section 10 - International Users */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">10.</span> International Data Transfers
              </h2>
              <p className="mb-3">
                Your information may be transferred to and processed in countries other than your country of residence. These countries may have different data protection laws.
              </p>
              <p>
                By using the Platform, you consent to the transfer of your information to our servers and service providers located globally. We take appropriate safeguards to ensure your data remains protected in accordance with this Privacy Policy.
              </p>
            </section>

            {/* Section 11 - Policy Updates */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">11.</span> Changes to This Policy
              </h2>
              <p className="mb-3">
                We may update this Privacy Policy from time to time to reflect changes in our practices or legal requirements. When we make changes:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li>We will update the "Last Updated" date at the top of this page</li>
                <li>Material changes will be communicated via email or platform notification</li>
                <li>Your continued use of the Platform after changes constitutes acceptance of the updated policy</li>
              </ul>
              <p className="text-sm text-gray-400">
                We encourage you to review this Privacy Policy periodically to stay informed about how we protect your data.
              </p>
            </section>

            {/* Section 12 - Contact */}
            <section className="p-6 rounded-xl bg-gray-900/50 border border-gray-800/50">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-yellow-400">12.</span> Contact Us
              </h2>
              <p className="mb-3">
                If you have questions, concerns, or requests regarding this Privacy Policy or your personal data, please contact us through:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>The platform's built-in support system</li>
                <li>Designated privacy contact channels</li>
                <li>VIP and ELITE subscribers receive priority privacy support</li>
              </ul>
              <p className="text-sm text-gray-400 mt-4 p-4 bg-black/30 rounded-lg border border-gray-700/50">
                We are committed to resolving privacy concerns promptly and transparently. You can expect a response within 30 days of your inquiry.
              </p>
            </section>

          </div>
        </div>

        {/* Footer Navigation */}
        <div className="mt-12 pt-8 border-t border-gray-800/50">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="flex gap-3 flex-wrap justify-center">
              <Link href="/terms" className="mining-btn-secondary px-6 py-2 flex items-center gap-2">
                Terms of Service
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
