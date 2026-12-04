export interface BackendPlatformMetrics {
  totalChildren: number;
  dau: number;
  mau: number;
  todayAssignments: number;
  todayCompletions: number;
  completionRate: number; // e.g. 0.75 for 75%
  averageCurrentStreak: number;
  longestStreak: number;
}

export interface GetMetricsResponse {
  success: boolean;
  metrics?: BackendPlatformMetrics;
  message?: string;
}

export interface StartExportResponse {
  success: boolean;
  jobId?: string;
  message?: string;
}

export type ExportJobState = 'active' | 'waiting' | 'delayed' | 'failed' | 'completed';

export interface ExportStatusResponse {
  success: boolean;
  state?: ExportJobState | string;
  message?: string;
}

export interface ExportJobResult {
  isCsv: boolean;
  data?: ExportStatusResponse;
  csvText?: string;
}
