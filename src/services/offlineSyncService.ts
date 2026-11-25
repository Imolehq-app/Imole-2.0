import { ChildApiClient } from './api/childApiClient';
import { StorageService } from './storageService';
import type { SubmitChallengePayload } from '../types/childApi';

const OFFLINE_QUEUE_KEY = 'imole_v1_offline_queue';

export interface QueuedSubmission {
  id: string;
  challengeId: string;
  payload: SubmitChallengePayload;
  timestamp: string;
}

export class OfflineSyncService {
  static getQueue(): QueuedSubmission[] {
    return StorageService.get<QueuedSubmission[]>(OFFLINE_QUEUE_KEY, []);
  }

  static enqueue(item: QueuedSubmission): void {
    const queue = this.getQueue();
    // Prevent duplicate entries for the same challenge
    if (queue.some((q) => q.challengeId === item.challengeId)) {
      return;
    }
    StorageService.set(OFFLINE_QUEUE_KEY, [...queue, item]);
  }

  static dequeue(id: string): void {
    const queue = this.getQueue();
    StorageService.set(
      OFFLINE_QUEUE_KEY,
      queue.filter((q) => q.id !== id)
    );
  }

  static clearQueue(): void {
    StorageService.remove(OFFLINE_QUEUE_KEY);
  }

  static async syncPending(): Promise<{ syncedCount: number; errors: number }> {
    if (!navigator.onLine || !ChildApiClient.hasToken()) {
      return { syncedCount: 0, errors: 0 };
    }

    const queue = this.getQueue();
    if (queue.length === 0) {
      return { syncedCount: 0, errors: 0 };
    }

    let syncedCount = 0;
    let errors = 0;

    for (const item of queue) {
      try {
        const res = await ChildApiClient.submitTodayChallenge(item.payload);
        if (res.success || res.message?.includes('already') || res.message?.includes('409')) {
          this.dequeue(item.id);
          syncedCount++;
        } else {
          errors++;
        }
      } catch {
        errors++;
      }
    }

    return { syncedCount, errors };
  }

  static initAutoSync(): () => void {
    const handleOnline = () => {
      console.log('[OfflineSyncService] Network reconnected, syncing pending drafts...');
      this.syncPending().catch(() => {});
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }
}

