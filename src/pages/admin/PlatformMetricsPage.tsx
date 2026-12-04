import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Users,
  Flame,
  CheckCircle2,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  FileSpreadsheet,
  Award,
  Zap,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type { BackendPlatformMetrics } from '../../types/adminAnalyticsApi';
import { useAdmin } from '../../hooks/useAdmin';

export const PlatformMetricsPage: React.FC = () => {
  const { isSuperAdmin } = useAdmin();
  const [metrics, setMetrics] = useState<BackendPlatformMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const requestSeqRef = useRef<number>(0);

  const fetchMetrics = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);

    try {
      const res = await AdminApiClient.getMetrics();
      if (seq !== requestSeqRef.current) return;

      if (res.success && res.metrics) {
        setMetrics(res.metrics);
        setLastRefreshed(new Date());
      } else {
        setError(res.message || 'Failed to retrieve platform metrics from backend.');
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(err instanceof Error ? err.message : 'Error loading platform performance data.');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  // If role is somehow not super_admin (defense-in-depth)
  if (!isSuperAdmin) {
    return (
      <div className="p-8 text-center bg-rose-50 border border-rose-200 rounded-3xl max-w-lg mx-auto mt-10">
        <AlertCircle className="w-12 h-12 text-rose-600 mx-auto mb-3" />
        <h2 className="text-base font-black text-rose-900 mb-1">Restricted Access</h2>
        <p className="text-xs text-rose-700 leading-relaxed mb-4">
          Platform Performance Metrics require Super Administrator privileges. Your current role does not have authorization to view aggregate child performance data.
        </p>
        <Link
          to="/admin/challenges"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-white text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-2xs"
        >
          Return to Challenge Library
        </Link>
      </div>
    );
  }

  // Calculated stickiness & ratios from actual backend metrics (clamped to prevent negative or >100% chart values)
  const completionPercentage = metrics
    ? Math.min(100, Math.max(0, Math.round(metrics.completionRate <= 1 ? metrics.completionRate * 100 : metrics.completionRate)))
    : 0;

  const stickinessRatio =
    metrics && metrics.mau > 0
      ? Math.min(100, Math.max(0, Math.round((metrics.dau / metrics.mau) * 100)))
      : 0;

  const monthlyOnly =
    metrics
      ? Math.max(0, metrics.mau - metrics.dau)
      : 0;

  const dormantLearners =
    metrics
      ? Math.max(0, metrics.totalChildren - metrics.mau)
      : 0;

  const remainingAssignments =
    metrics
      ? Math.max(0, metrics.todayAssignments - metrics.todayCompletions)
      : 0;

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-100 text-[#B83806] flex items-center justify-center font-bold shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Platform Performance &amp; Metrics
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#B83806]/10 text-[#B83806] flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Super Admin
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live curriculum and user engagement telemetry returned by <code>GET /admin/metrics</code>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/analytics"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export CSV</span>
          </Link>

          <button
            type="button"
            onClick={fetchMetrics}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold bg-[#B83806] hover:bg-[#9E3005] text-white rounded-xl transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Last Refreshed Notice */}
      {lastRefreshed && (
        <div className="text-[11px] text-slate-400 font-medium px-1 flex items-center gap-1.5 -mt-3">
          <Calendar className="w-3 h-3" />
          <span>Last synchronized: {lastRefreshed.toLocaleTimeString()} ({lastRefreshed.toLocaleDateString()})</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchMetrics}
            className="text-xs font-bold underline hover:opacity-80 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(6)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className="p-5 rounded-3xl border border-slate-200/80 bg-white shadow-2xs animate-pulse space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-24 h-3 bg-slate-200 rounded-md" />
                  <div className="w-8 h-8 bg-slate-100 rounded-xl" />
                </div>
                <div className="w-16 h-8 bg-slate-200 rounded-lg" />
                <div className="w-32 h-2.5 bg-slate-100 rounded-md" />
              </div>
            ))}
        </div>
      )}

      {/* Real Metrics Display */}
      {metrics && (
        <>
          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Total Children */}
            <div className="p-5 rounded-3xl border border-blue-100 bg-white shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Total Registered Children
                </span>
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-3xl font-black text-slate-900 block leading-tight">
                  {metrics.totalChildren.toLocaleString()}
                </span>
                <span className="text-[11px] font-medium text-slate-400 mt-1 block">
                  Total learner accounts in platform
                </span>
              </div>
            </div>

            {/* Daily Active Users (DAU) */}
            <div className="p-5 rounded-3xl border border-emerald-100 bg-white shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Daily Active Learners (DAU)
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Zap className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-3xl font-black text-slate-900 block leading-tight">
                  {metrics.dau.toLocaleString()}
                </span>
                <span className="text-[11px] font-medium text-emerald-600 mt-1 block font-semibold">
                  Submitted a challenge today
                </span>
              </div>
            </div>

            {/* Monthly Active Users (MAU) */}
            <div className="p-5 rounded-3xl border border-teal-100 bg-white shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Monthly Active Learners (MAU)
                </span>
                <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-3xl font-black text-slate-900 block leading-tight">
                  {metrics.mau.toLocaleString()}
                </span>
                <span className="text-[11px] font-medium text-slate-400 mt-1 block">
                  Active in past 30 days ({Math.round(metrics.totalChildren > 0 ? (metrics.mau / metrics.totalChildren) * 100 : 0)}% of total)
                </span>
              </div>
            </div>

            {/* Completion Rate */}
            <div className="p-5 rounded-3xl border border-orange-100 bg-white shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Challenge Completion Rate
                </span>
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#B83806] flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-3xl font-black text-slate-900 block leading-tight">
                  {completionPercentage}%
                </span>
                <span className="text-[11px] font-medium text-slate-400 mt-1 block">
                  Ratio of assignments completed ({metrics.todayCompletions}/{metrics.todayAssignments || 1})
                </span>
              </div>
            </div>

            {/* Average Current Streak */}
            <div className="p-5 rounded-3xl border border-amber-100 bg-white shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Average Learning Streak
                </span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <Flame className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-3xl font-black text-slate-900 block leading-tight">
                  {metrics.averageCurrentStreak.toFixed(1)} <span className="text-base font-bold text-slate-400">Days</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400 mt-1 block">
                  Across all active learners
                </span>
              </div>
            </div>

            {/* Longest Platform Streak */}
            <div className="p-5 rounded-3xl border border-purple-100 bg-white shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Longest Recorded Streak
                </span>
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-3xl font-black text-slate-900 block leading-tight">
                  {metrics.longestStreak} <span className="text-base font-bold text-slate-400">Days</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400 mt-1 block">
                  Best habit retention milestone
                </span>
              </div>
            </div>
          </div>

          {/* Visualizations Section: Daily Activity & User Retention */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Visualizer 1: Today's Daily Challenge Funnel */}
            <div className="p-6 rounded-3xl border border-[#EDE8E1] bg-white shadow-2xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Today's Challenge Pipeline
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Live breakdown of today's distributed assignments vs submitted completions.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {completionPercentage}% Solved
                </span>
              </div>

              {/* Stacked Progress Bar */}
              <div className="space-y-2">
                <div className="w-full bg-slate-100 h-4 rounded-xl overflow-hidden flex">
                  <div
                    className="bg-[#B83806] h-full transition-all duration-700"
                    style={{ width: `${completionPercentage}%` }}
                    title={`Completed: ${metrics.todayCompletions}`}
                  />
                  <div
                    className="bg-orange-100 h-full transition-all duration-700"
                    style={{ width: `${100 - completionPercentage}%` }}
                    title={`Remaining: ${remainingAssignments}`}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B83806]" />
                    <span>Completed ({metrics.todayCompletions})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-200" />
                    <span>In-Progress / Pending ({remainingAssignments})</span>
                  </div>
                </div>
              </div>

              {/* Ratio Metric Details */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Assignments
                  </span>
                  <span className="text-base font-black text-slate-900">
                    {metrics.todayAssignments}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Completions
                  </span>
                  <span className="text-base font-black text-[#B83806]">
                    {metrics.todayCompletions}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Pass Ratio
                  </span>
                  <span className="text-base font-black text-emerald-700">
                    {metrics.completionRate.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Visualizer 2: Platform Stickiness & Engagement (DAU / MAU) */}
            <div className="p-6 rounded-3xl border border-[#EDE8E1] bg-white shadow-2xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    User Activity &amp; Platform Stickiness
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    DAU-to-MAU engagement ratio measuring regular daily learner return rate.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-blue-50 text-blue-700 border border-blue-200">
                  {stickinessRatio}% Stickiness
                </span>
              </div>

              {/* Segmented Distribution Bar */}
              <div className="space-y-2">
                <div className="w-full bg-slate-100 h-4 rounded-xl overflow-hidden flex">
                  <div
                    className="bg-blue-600 h-full transition-all duration-700"
                    style={{ width: `${stickinessRatio}%` }}
                    title={`DAU: ${metrics.dau}`}
                  />
                  <div
                    className="bg-blue-200 h-full transition-all duration-700"
                    style={{ width: `${100 - stickinessRatio}%` }}
                    title={`Monthly Only: ${monthlyOnly}`}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    <span>Daily Active (DAU: {metrics.dau})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-200" />
                    <span>Monthly Only ({monthlyOnly})</span>
                  </div>
                </div>
              </div>

              {/* Platform User Engagement Breakdown */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Daily Learners
                  </span>
                  <span className="text-base font-black text-blue-700">
                    {metrics.dau}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Monthly Active
                  </span>
                  <span className="text-base font-black text-slate-800">
                    {metrics.mau}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Dormant &gt;30d
                  </span>
                  <span className="text-base font-black text-slate-500">
                    {dormantLearners}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
