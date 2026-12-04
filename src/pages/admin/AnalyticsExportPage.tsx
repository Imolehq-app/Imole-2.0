import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FileSpreadsheet,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Activity,
  XCircle,
  FileText,
} from 'lucide-react';
import { AdminApiClient } from '../../services/api/adminApiClient';
import { useAdmin } from '../../hooks/useAdmin';

export const AnalyticsExportPage: React.FC = () => {
  const { isSuperAdmin } = useAdmin();

  // Export process state
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobState, setJobState] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [completedCsv, setCompletedCsv] = useState<string | null>(null);
  const [completedJobId, setCompletedJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pollingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isCancelledRef = useRef<boolean>(false);
  const pollAttemptsRef = useRef<number>(0);
  const MAX_POLL_ATTEMPTS = 60; // 2.5 minutes timeout limit

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      isCancelledRef.current = true;
      if (pollingTimerRef.current) clearTimeout(pollingTimerRef.current);
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    };
  }, []);

  // Timer to count elapsed time while export is running
  useEffect(() => {
    if (isExporting) {
      setElapsedSeconds(0);
      elapsedTimerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    }

    return () => {
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    };
  }, [isExporting]);

  // If role is somehow not super_admin
  if (!isSuperAdmin) {
    return (
      <div className="p-8 text-center bg-rose-50 border border-rose-200 rounded-3xl max-w-lg mx-auto mt-10">
        <AlertCircle className="w-12 h-12 text-rose-600 mx-auto mb-3" />
        <h2 className="text-base font-black text-rose-900 mb-1">Restricted Access</h2>
        <p className="text-xs text-rose-700 leading-relaxed mb-4">
          Analytics Data Export requires Super Administrator privileges. Your current role does not have permission to trigger or download raw platform exports.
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

  // Trigger browser download of CSV string
  const triggerBrowserDownload = (csvText: string, jobId: string) => {
    try {
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      link.setAttribute('download', `imole-analytics-export-job-${jobId}-${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to trigger automatic CSV download:', err);
    }
  };

  // Poll export job status until ready
  const pollJobStatus = async (jobId: string) => {
    if (isCancelledRef.current) return;

    pollAttemptsRef.current += 1;
    if (pollAttemptsRef.current > MAX_POLL_ATTEMPTS) {
      setIsExporting(false);
      setActiveJobId(null);
      setError('Export timed out after waiting 2.5 minutes. Please try again later.');
      return;
    }

    try {
      const result = await AdminApiClient.getExportJob(jobId);
      if (isCancelledRef.current) return;

      if (result.isCsv && result.csvText) {
        // Job finished and CSV downloaded!
        setIsExporting(false);
        setActiveJobId(null);
        setJobState('completed');
        setCompletedCsv(result.csvText);
        setCompletedJobId(jobId);
        triggerBrowserDownload(result.csvText, jobId);
        return;
      }

      // Still running as JSON state
      if (result.data) {
        const state = result.data.state || 'active';
        setJobState(state);

        if (state === 'failed') {
          setIsExporting(false);
          setActiveJobId(null);
          setError(result.data.message || 'Background export job failed on backend.');
          return;
        }

        // Schedule next poll in 2.5 seconds
        pollingTimerRef.current = setTimeout(() => {
          pollJobStatus(jobId);
        }, 2500);
      }
    } catch (err) {
      if (isCancelledRef.current) return;
      setIsExporting(false);
      setActiveJobId(null);
      setError(err instanceof Error ? err.message : 'Error checking export job status.');
    }
  };

  // Start Export Handler
  const handleStartExport = async () => {
    setError(null);
    setJobState(null);
    setCompletedCsv(null);
    setCompletedJobId(null);
    setIsExporting(true);
    isCancelledRef.current = false;
    pollAttemptsRef.current = 0;

    try {
      const res = await AdminApiClient.startExport();
      if (!res.success || !res.jobId) {
        setIsExporting(false);
        setError(res.message || 'Failed to start export job on backend.');
        return;
      }

      const jobId = res.jobId;
      setActiveJobId(jobId);
      setJobState('active');

      // Start polling after a brief initial pause
      pollingTimerRef.current = setTimeout(() => {
        pollJobStatus(jobId);
      }, 1500);
    } catch (err) {
      setIsExporting(false);
      setError(err instanceof Error ? err.message : 'Error initiating export request.');
    }
  };

  // Cancel Handler
  const handleCancelExport = () => {
    isCancelledRef.current = true;
    if (pollingTimerRef.current) clearTimeout(pollingTimerRef.current);
    if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    setIsExporting(false);
    setActiveJobId(null);
    setJobState(null);
  };

  // Calculate stats on completed CSV
  const csvRowCount = completedCsv ? completedCsv.trim().split('\n').length - 1 : 0;
  const csvSizeKb = completedCsv ? (new Blob([completedCsv]).size / 1024).toFixed(1) : 0;

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Analytics Data Export
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Super Admin
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Generate and download full curriculum, learner telemetry, and completion logs via <code>GET /admin/analytics/export</code>.
            </p>
          </div>
        </div>

        <Link
          to="/admin/metrics"
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
        >
          <Activity className="w-3.5 h-3.5 text-[#B83806]" />
          <span>Platform Metrics</span>
        </Link>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between shadow-2xs animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleStartExport}
            className="text-xs font-bold underline hover:opacity-80 cursor-pointer"
          >
            Retry Export
          </button>
        </div>
      )}

      {/* Main Export Action Card */}
      <div className="p-6 rounded-3xl border border-[#EDE8E1] bg-white shadow-2xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h3 className="text-base font-black text-slate-900 mb-1">
              Platform Activity &amp; Progress CSV Export
            </h3>
            <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
              Initiates an asynchronous background export job on the Imole backend. Once generated, the server streams the consolidated CSV file directly to your browser for partner reporting, pilot audits, or institutional research.
            </p>
          </div>

          <div className="shrink-0">
            {!isExporting ? (
              <button
                type="button"
                onClick={handleStartExport}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-bold bg-[#B83806] hover:bg-[#9E3005] text-white rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Start CSV Export</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCancelExport}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Export Job Monitor */}
        {isExporting && (
          <div className="p-5 rounded-2xl border border-amber-200/90 bg-amber-50/50 space-y-3 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 text-amber-700 animate-spin" />
                <h4 className="text-xs font-black text-amber-950 uppercase tracking-wide">
                  Export Job In Progress
                </h4>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-200/60 text-amber-900">
                Job #{activeJobId || '...'}
              </span>
            </div>

            <p className="text-xs text-amber-800 leading-relaxed font-medium">
              The backend is assembling platform records into CSV format. This process runs asynchronously; polling status via <code>GET /admin/analytics/export/{activeJobId}</code>...
            </p>

            <div className="flex items-center gap-4 text-xs font-semibold text-amber-900 pt-1">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-700" />
                <span>Elapsed: {elapsedSeconds}s</span>
              </div>
              <div>
                <span>State: </span>
                <span className="capitalize font-mono font-bold text-amber-800">
                  {jobState || 'queued'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Export Completed Card */}
        {completedCsv && (
          <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-black text-emerald-950 uppercase tracking-wide">
                    CSV Ready &amp; Downloaded
                  </h4>
                  <p className="text-[11px] text-emerald-800 font-medium">
                    Job #{completedJobId} completed in {elapsedSeconds}s ({csvRowCount} records, {csvSizeKb} KB)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => completedJobId && triggerBrowserDownload(completedCsv, completedJobId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors shadow-2xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Again</span>
              </button>
            </div>

            {/* CSV Snippet Preview */}
            <div className="p-3 bg-white/80 rounded-xl border border-emerald-200/60 font-mono text-[10px] text-slate-700 overflow-x-auto max-h-36">
              <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1 flex items-center gap-1">
                <FileText className="w-3 h-3" />
                Header Preview:
              </div>
              <pre className="whitespace-pre">
                {completedCsv.split('\n').slice(0, 4).join('\n')}
              </pre>
            </div>
          </div>
        )}

        {/* Technical Specification Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-[11px] text-slate-500">
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="font-extrabold text-slate-700 block mb-0.5">HTTP 202 Accepted</span>
            <span>Initiates an async worker job returning a persistent Job ID.</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="font-extrabold text-slate-700 block mb-0.5">Content-Type Streaming</span>
            <span>Transitions dynamically from application/json to text/csv when complete.</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="font-extrabold text-slate-700 block mb-0.5">Strict RBAC</span>
            <span>Gated exclusively to validated super_admin sessions.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
