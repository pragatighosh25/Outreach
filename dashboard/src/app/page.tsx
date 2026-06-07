'use client';

import React, { useEffect, useState } from 'react';

interface Company {
  name: string;
  domain: string;
}

interface Contact {
  name: string;
  title: string;
  linkedinUrl?: string;
}

interface Prospect {
  company: Company;
  contact: Contact;
}

interface Email {
  companyName: string;
  contactName: string;
  contactRole: string;
  email: string;
  subject: string;
  body: string;
  status: 'pending' | 'sent' | 'failed' | 'skipped';
}

interface DashboardState {
  lastUpdated?: string;
  stage: string;
  companies: Company[];
  prospects: Prospect[];
  emails: Email[];
  logs: string[];
}

export default function DashboardPage() {
  const [state, setState] = useState<DashboardState>({
    stage: 'not_started',
    companies: [],
    prospects: [],
    emails: [],
    logs: ['Initializing...']
  });

  const [activeTab, setActiveTab] = useState<'companies' | 'contacts' | 'emails' | 'logs'>('companies');

  useEffect(() => {
    const fetchState = async () => {
      try {
        const res = await fetch('/api/state');
        if (res.ok) {
          const data = await res.json();
          setState(data);
        }
      } catch (err) {
        // Suppress errors during polling
      }
    };

    fetchState();
    const interval = setInterval(fetchState, 2000);
    return () => clearInterval(interval);
  }, []);

  const getStageBadge = (stage: string) => {
    switch (stage) {
      case 'init':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">Initializing</span>;
      case 'ocean':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 animate-pulse">Finding Lookalikes</span>;
      case 'prospeo':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 animate-pulse">Finding Decision Makers</span>;
      case 'eazyreach':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30 animate-pulse">Resolving Work Emails</span>;
      case 'emails':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">Templates Ready</span>;
      case 'sending':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-green-500/20 text-green-400 border border-green-500/30 animate-pulse">Outreach Sending</span>;
      case 'completed':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Completed</span>;
      case 'dryrun':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-gray-500/20 text-gray-400 border border-gray-500/30">Dry Run Completed</span>;
      case 'cancelled':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-red-500/20 text-red-400 border border-red-500/30">Cancelled</span>;
      case 'error':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-red-600/20 text-red-500 border border-red-500/40">Error</span>;
      default:
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-gray-800 text-gray-400 border border-gray-700">Idle / Not Started</span>;
    }
  };

  const getSentCount = () => state.emails.filter(e => e.status === 'sent').length;
  const getFailedCount = () => state.emails.filter(e => e.status === 'failed').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                Reachflow
              </span>
              <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                v1.0.0
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-1">
              Real-time Outbound Prospecting & Outreach Automation Dashboard
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right sm:block hidden">
              <p className="text-xs text-slate-500">Pipeline Status</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {state.lastUpdated ? `Sync: ${new Date(state.lastUpdated).toLocaleTimeString()}` : 'No active sync'}
              </p>
            </div>
            {getStageBadge(state.stage)}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col gap-8">
        
        {/* KPI Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-slate-900/60 border border-slate-800/80 p-6 rounded-2xl backdrop-blur relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl group-hover:bg-cyan-500/10 transition-all"></div>
            <p className="text-sm text-slate-400 font-medium">Similar Companies</p>
            <p className="text-3xl font-bold mt-2 text-cyan-400">{state.companies.length}</p>
            <p className="text-xs text-slate-500 mt-1">Discovered via Ocean.io</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 p-6 rounded-2xl backdrop-blur relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 rounded-full blur-xl group-hover:bg-yellow-500/10 transition-all"></div>
            <p className="text-sm text-slate-400 font-medium">Contacts Discovered</p>
            <p className="text-3xl font-bold mt-2 text-yellow-400">{state.prospects.length}</p>
            <p className="text-xs text-slate-500 mt-1">Filtered target roles</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 p-6 rounded-2xl backdrop-blur relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-xl group-hover:bg-purple-500/10 transition-all"></div>
            <p className="text-sm text-slate-400 font-medium">Verified Work Emails</p>
            <p className="text-3xl font-bold mt-2 text-purple-400">{state.emails.length}</p>
            <p className="text-xs text-slate-500 mt-1">Verified via Eazyreach</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 p-6 rounded-2xl backdrop-blur relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/5 rounded-full blur-xl group-hover:bg-green-500/10 transition-all"></div>
            <p className="text-sm text-slate-400 font-medium">Outreach Campaigns</p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold text-green-400">{getSentCount()}</span>
              <span className="text-xs text-slate-500">sent</span>
              {getFailedCount() > 0 && (
                <>
                  <span className="text-xl font-semibold text-red-500 ml-2">{getFailedCount()}</span>
                  <span className="text-xs text-slate-500">failed</span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">Delivered via Brevo SMTP</p>
          </div>
        </section>

        {/* Console & Data Tabs */}
        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden flex flex-col flex-1 min-h-[400px] backdrop-blur">
          {/* Tab Navigation */}
          <div className="border-b border-slate-800 bg-slate-900/50 px-6 py-2 flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('companies')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === 'companies' ? 'bg-slate-800 text-cyan-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Lookalike Companies ({state.companies.length})
            </button>
            <button
              onClick={() => setActiveTab('contacts')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === 'contacts' ? 'bg-slate-800 text-yellow-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Discovered Contacts ({state.prospects.length})
            </button>
            <button
              onClick={() => setActiveTab('emails')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === 'emails' ? 'bg-slate-800 text-purple-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Verified Emails & Copy ({state.emails.length})
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === 'logs' ? 'bg-slate-800 text-orange-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live Pipeline Console ({state.logs.length})
            </button>
          </div>

          {/* Tab Content Panels */}
          <div className="p-6 flex-1 overflow-y-auto max-h-[500px]">
            {activeTab === 'companies' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {state.companies.length === 0 ? (
                  <p className="text-slate-500 text-sm italic col-span-full py-4 text-center">No lookalike companies discovered yet.</p>
                ) : (
                  state.companies.map((company, i) => (
                    <div key={i} className="bg-slate-900/80 border border-slate-800/80 p-4 rounded-xl flex justify-between items-center hover:border-slate-700/60 transition-all">
                      <div>
                        <h4 className="font-semibold text-slate-200">{company.name}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">{company.domain}</p>
                      </div>
                      <a
                        href={`https://${company.domain}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
                      >
                        Visit Website
                      </a>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'contacts' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase">
                      <th className="pb-3 px-4">Contact Name</th>
                      <th className="pb-3 px-4">Job Title</th>
                      <th className="pb-3 px-4">Company</th>
                      <th className="pb-3 px-4">LinkedIn Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 text-sm">
                    {state.prospects.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-slate-500 text-sm italic text-center">No target contacts discovered yet.</td>
                      </tr>
                    ) : (
                      state.prospects.map((p, i) => (
                        <tr key={i} className="hover:bg-slate-800/20 transition-all">
                          <td className="py-3 px-4 font-semibold text-slate-200">{p.contact.name}</td>
                          <td className="py-3 px-4 text-slate-300">{p.contact.title}</td>
                          <td className="py-3 px-4 text-slate-400">{p.company.name}</td>
                          <td className="py-3 px-4">
                            {p.contact.linkedinUrl ? (
                              <a
                                href={p.contact.linkedinUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-yellow-400 hover:underline"
                              >
                                View LinkedIn
                              </a>
                            ) : (
                              <span className="text-xs text-slate-600">Not Available</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'emails' && (
              <div className="flex flex-col gap-6">
                {state.emails.length === 0 ? (
                  <p className="text-slate-500 text-sm italic py-4 text-center">No verified email campaigns generated yet.</p>
                ) : (
                  state.emails.map((e, i) => (
                    <div key={i} className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 hover:border-slate-800 transition-all flex flex-col gap-3">
                      <div className="flex flex-wrap justify-between items-center border-b border-slate-800/50 pb-3 gap-2">
                        <div>
                          <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">Recipient Info</span>
                          <h4 className="text-base font-bold text-slate-200 mt-1">{e.contactName}</h4>
                          <p className="text-xs text-slate-400">{e.contactRole} @ {e.companyName}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full border border-slate-700">
                            {e.email}
                          </span>
                          {e.status === 'sent' && <span className="text-xs bg-green-500/20 text-green-400 border border-green-500/30 px-3 py-1 rounded-full font-bold">Sent</span>}
                          {e.status === 'failed' && <span className="text-xs bg-red-500/20 text-red-400 border border-red-500/30 px-3 py-1 rounded-full font-bold">Failed</span>}
                          {e.status === 'skipped' && <span className="text-xs bg-gray-500/20 text-gray-400 border border-gray-500/30 px-3 py-1 rounded-full font-bold">Skipped</span>}
                          {e.status === 'pending' && <span className="text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-3 py-1 rounded-full font-bold animate-pulse">Pending Approval</span>}
                        </div>
                      </div>

                      <div className="text-sm">
                        <p className="font-semibold text-slate-300"><span className="text-slate-500 font-normal">Subject:</span> {e.subject}</p>
                        <pre className="mt-3 bg-slate-950/80 p-4 rounded-lg border border-slate-800/50 text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                          {e.body}
                        </pre>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'logs' && (
              <div className="bg-slate-950 p-5 rounded-xl border border-slate-800/60 font-mono text-xs text-slate-300 flex flex-col gap-1.5 min-h-[300px] leading-relaxed">
                {state.logs.map((log, i) => {
                  let lineClass = 'text-slate-400';
                  if (log.includes('✓')) lineClass = 'text-green-400 font-bold';
                  if (log.includes('✗') || log.includes('failed') || log.includes('[CRITICAL ERROR]')) lineClass = 'text-red-400 font-bold';
                  if (log.includes('⚠')) lineClass = 'text-yellow-400';
                  if (log.includes('Starting outreach') || log.includes('Executing Outreach')) lineClass = 'text-magenta-400 font-semibold border-b border-slate-900 pb-1 mt-3 first:mt-0';

                  return (
                    <div key={i} className={lineClass}>
                      {log}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-600">
        Reachflow outreach automation engine © 2026. Built with Node.js, TypeScript, Next.js, and Tailwind CSS.
      </footer>
    </div>
  );
}
