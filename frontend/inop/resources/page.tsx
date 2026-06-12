"use client";

import { FileText, Download, BookOpen, Code, Rocket } from "lucide-react";
import Link from "next/link";
import AnimatedPatternBackground from "../../components/AnimatedPatternBackground";
import MobileBottomNav from "../../components/MobileBottomNav";

export default function ResourcesPage() {
  const resources = [
    {
      title: "User Guide",
      description: "Complete platform user guide covering registration, authentication, dashboard navigation, rewards system, subscriptions, security features, and troubleshooting.",
      icon: BookOpen,
      pdfUrl: "/docs/USER_GUIDE.pdf",
      pages: "33 pages",
      audience: "All Users",
      color: "yellow"
    },
    {
      title: "Node Operator Guide",
      description: "Technical setup manual with step-by-step instructions for Windows and Linux node installation, configuration, monitoring, optimization, and best practices.",
      icon: Rocket,
      pdfUrl: "/docs/NODE_OPERATOR_GUIDE.pdf",
      pages: "33 pages",
      audience: "Node Operators",
      color: "green"
    },
    {
      title: "Investor & VC Guide",
      description: "Comprehensive business overview including market analysis, revenue model, tokenomics, growth projections, competitive landscape, and investment thesis.",
      icon: FileText,
      pdfUrl: "/docs/INVESTOR_VC_GUIDE.pdf",
      pages: "33 pages",
      audience: "Investors & VCs",
      color: "purple"
    },
    {
      title: "Developer Documentation",
      description: "Technical documentation with API reference, architecture overview, authentication flows, database schema, deployment guides, and integration examples.",
      icon: Code,
      pdfUrl: "/docs/DEVELOPER_GUIDE.pdf",
      pages: "35 pages",
      audience: "Developers",
      color: "blue"
    }
  ];

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Animated background - same as landing page */}
      <AnimatedPatternBackground />

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
            Documentation & Resources
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Everything you need to succeed as an Interchained node operator. Download comprehensive guides in PDF format.
          </p>
        </div>

        {/* Resources Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {resources.map((resource, index) => {
            const Icon = resource.icon;
            const colorClasses = {
              yellow: "from-yellow-400 to-orange-500",
              green: "from-green-400 to-emerald-500",
              purple: "from-purple-400 to-pink-500",
              blue: "from-blue-400 to-cyan-500"
            };
            
            return (
              <div
                key={index}
                className="group relative bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 hover:border-yellow-400/50 transition-all duration-300"
              >
                {/* Icon */}
                <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${colorClasses[resource.color as keyof typeof colorClasses]} p-0.5 mb-6`}>
                  <div className="w-full h-full bg-black rounded-xl flex items-center justify-center">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                </div>

                {/* Content */}
                <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-yellow-400 transition-colors">
                  {resource.title}
                </h3>
                <p className="text-gray-400 mb-4 leading-relaxed">
                  {resource.description}
                </p>

                {/* Meta */}
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-6">
                  <span className="flex items-center gap-1">
                    <FileText className="w-4 h-4" />
                    {resource.pages}
                  </span>
                  <span>•</span>
                  <span>{resource.audience}</span>
                </div>

                {/* Download Button */}
                <a
                  href={resource.pdfUrl}
                  download
                  className="mining-btn px-6 py-3 inline-flex items-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Download PDF
                </a>
              </div>
            );
          })}
        </div>

        {/* Additional Resources */}
        <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8">
          <h2 className="text-3xl font-bold mb-6 text-white">Additional Resources</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <Link
              href="/docs/node-setup"
              className="flex items-start gap-4 p-6 bg-black/50 rounded-xl border border-gray-800 hover:border-yellow-400/50 transition-all group"
            >
              <div className="w-12 h-12 rounded-lg bg-yellow-400/20 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-6 h-6 text-yellow-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2 group-hover:text-yellow-400 transition-colors">
                  Node Setup Guide
                </h3>
                <p className="text-gray-400 text-sm">
                  Step-by-step instructions for Windows and Linux node installation.
                </p>
              </div>
            </Link>

            <Link
              href="/rules"
              className="flex items-start gap-4 p-6 bg-black/50 rounded-xl border border-gray-800 hover:border-yellow-400/50 transition-all group"
            >
              <div className="w-12 h-12 rounded-lg bg-yellow-400/20 flex items-center justify-center flex-shrink-0">
                <FileText className="w-6 h-6 text-yellow-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2 group-hover:text-yellow-400 transition-colors">
                  Rules & Handbook
                </h3>
                <p className="text-gray-400 text-sm">
                  Platform rules, reward formulas, and operator guidelines.
                </p>
              </div>
            </Link>

            <a
              href="https://github.com/interchained/interchained/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 p-6 bg-black/50 rounded-xl border border-gray-800 hover:border-yellow-400/50 transition-all group"
            >
              <div className="w-12 h-12 rounded-lg bg-yellow-400/20 flex items-center justify-center flex-shrink-0">
                <Download className="w-6 h-6 text-yellow-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2 group-hover:text-yellow-400 transition-colors">
                  Download Node Software
                </h3>
                <p className="text-gray-400 text-sm">
                  Get the latest Interchained node binaries from GitHub.
                </p>
              </div>
            </a>

            <a
              href="https://t.me/Interchained"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 p-6 bg-black/50 rounded-xl border border-gray-800 hover:border-yellow-400/50 transition-all group"
            >
              <div className="w-12 h-12 rounded-lg bg-yellow-400/20 flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z"/>
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2 group-hover:text-yellow-400 transition-colors">
                  Join Telegram Community
                </h3>
                <p className="text-gray-400 text-sm">
                  Get support and connect with other operators.
                </p>
              </div>
            </a>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-yellow-400 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Home
          </Link>
        </div>
      </div>

      
      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div className="md:hidden" style={{ height: '130px', minHeight: '130px', visibility: 'hidden' }} aria-hidden="true">
        ⚡ Powered by Interchained
      </div>
      
      <MobileBottomNav />
    </div>
  );
}
