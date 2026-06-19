import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle,
  Zap,
  Activity,
  RefreshCw,
  ExternalLink,
  Bot,
  BrainCircuit,
  Search,
} from 'lucide-react';
import { getReportSummary, getRecentActivity, triggerRefresh } from '../api/reports';
import type { ReportSummary, RecentActivityItem } from '../types';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function StaffDashboardPage() {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [activity, setActivity] = useState<RecentActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const powerBiEmbedUrl = import.meta.env.VITE_POWERBI_EMBED_URL || '';

  const fetchData = async () => {
    try {
      const [sumData, actData] = await Promise.all([
        getReportSummary(),
        getRecentActivity(15),
      ]);
      setSummary(sumData);
      setActivity(actData);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data.');
    }
  };

  useEffect(() => {
    fetchData().finally(() => setIsLoading(false));
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await triggerRefresh();
      await fetchData();
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsRefreshing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner message="Loading dashboard data..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">
            Staff Dashboard
          </h1>
          <p className="text-gray-400">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex space-x-3">
          <Link to="/status" className="btn-secondary">
            <Search className="w-4 h-4 mr-2" />
            Find Permit
          </Link>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="btn-primary"
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 mb-8">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 font-medium">Total Permits</h3>
            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white">
            {summary?.totalPermits || 0}
          </div>
          <div className="mt-2 text-sm text-gray-400">
            <span className="text-blue-400">
              {summary?.submittedThisWeek || 0}
            </span>{' '}
            submitted this week
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 font-medium">Pending Review</h3>
            <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white">
            {summary?.pendingCount || 0}
          </div>
          <div className="mt-2 text-sm text-gray-400">
            Avg {summary?.avgProcessingDays?.toFixed(1) || 0} days to process
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 font-medium">Approved This Week</h3>
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white">
            {summary?.approvedThisWeek || 0}
          </div>
          <div className="mt-2 text-sm text-gray-400">
            <span className="text-emerald-400">Keep up the good work!</span>
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 font-medium">Automation Rate</h3>
            <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white">
            {(summary?.automationRate || 0).toFixed(1)}%
          </div>
          <div className="mt-2 text-sm text-gray-400">
            Actions handled by AI & Flows
          </div>
        </div>
      </div>

      {/* Main Grid: Power BI & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 flex flex-col space-y-6">
          {/* Power BI Embed */}
          <div className="glass-card p-6 flex flex-col h-full min-h-[500px]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white flex items-center">
                <Activity className="w-5 h-5 mr-2 text-blue-400" />
                Analytics & Reporting
              </h2>
            </div>
            <div className="flex-grow rounded-lg overflow-hidden bg-black/20 border border-gray-800">
              {powerBiEmbedUrl ? (
                <iframe
                  title="Power BI Report"
                  src={powerBiEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 'none', minHeight: '500px' }}
                  allowFullScreen
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 mb-4">
                    <Activity className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-medium text-white mb-2">
                    Power BI Dashboard Not Configured
                  </h3>
                  <p className="text-gray-400 max-w-md mx-auto mb-6">
                    Connect this portal to your PermitFlow Power BI dashboard by
                    setting the <code className="text-blue-300">VITE_POWERBI_EMBED_URL</code>{' '}
                    environment variable.
                  </p>
                  <div className="bg-white/5 border border-white/10 rounded p-4 text-left w-full max-w-lg text-sm text-gray-300">
                    <p className="font-semibold mb-2">How to set it up:</p>
                    <ol className="list-decimal pl-5 space-y-1 text-gray-400">
                      <li>Publish the provided .pbix file to Power BI Service</li>
                      <li>Click File &gt; Embed report &gt; Publish to web</li>
                      <li>Copy the generated iframe URL</li>
                      <li>Restart the frontend server</li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="glass-card p-6 flex flex-col h-full max-h-[800px]">
          <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-purple-400" />
            Recent Activity
          </h2>
          <div className="flex-grow overflow-y-auto pr-2 custom-scrollbar space-y-4">
            {activity.length > 0 ? (
              activity.map((item) => (
                <div
                  key={item.id}
                  className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-colors"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-medium text-white">
                      Permit {item.permitNumber}
                    </div>
                    <div className="text-xs text-gray-400 whitespace-nowrap ml-2">
                      {new Date(item.performedAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  <p className="text-sm text-gray-300 mb-3">{item.action}</p>
                  <div className="flex items-center justify-between">
                    {item.status && <StatusBadge status={item.status} size="sm" />}
                    
                    {item.isAutomated && (
                      <div className="flex items-center text-xs font-medium px-2 py-1 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {item.automatedBy === 'PowerAutomate' ? (
                          <>
                            <Zap className="w-3 h-3 mr-1" /> Power Automate
                          </>
                        ) : item.automatedBy === 'AIAgent' ? (
                          <>
                            <BrainCircuit className="w-3 h-3 mr-1" /> AI Agent
                          </>
                        ) : (
                          <>
                            <Bot className="w-3 h-3 mr-1" /> System
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-400 text-center py-8">
                No recent activity found.
              </p>
            )}
          </div>
          <div className="mt-4 pt-4 border-t border-white/10 text-center">
            <Link
              to="/status"
              className="text-sm text-blue-400 hover:text-blue-300 flex items-center justify-center"
            >
              View Full History
              <ExternalLink className="w-3 h-3 ml-1" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
