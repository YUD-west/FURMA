export interface QueuedAction {
  id: string;
  type: 'REPORT_INCIDENT' | 'CORROBORATE_INCIDENT' | 'DISPUTE_INCIDENT';
  payload: any;
  timestamp: number;
  retries: number;
}

export type OfflineSyncHandler = (action: QueuedAction) => Promise<any>;
export type QueueListener = (count: number, isOnline: boolean) => void;

const QUEUE_KEY = 'furma_offline_action_queue';

export class OfflineQueueService {
  private queue: QueuedAction[] = [];
  private isSyncing = false;
  private syncHandler: OfflineSyncHandler | null = null;
  private listeners: Set<QueueListener> = new Set();

  constructor() {
    this.loadQueue();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        console.log('[OfflineQueue] Network connection restored. Triggering automatic sync...');
        this.notify();
        this.syncQueue();
      });
      window.addEventListener('offline', () => {
        this.notify();
      });
    }
  }

  public registerSyncHandler(handler: OfflineSyncHandler) {
    this.syncHandler = handler;
  }

  public subscribe(listener: QueueListener): () => void {
    this.listeners.add(listener);
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    listener(this.queue.length, isOnline);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    this.listeners.forEach((fn) => {
      try {
        fn(this.queue.length, isOnline);
      } catch (e) {
        console.error('[OfflineQueue] Error in queue listener:', e);
      }
    });
  }

  private loadQueue() {
    try {
      const data = localStorage.getItem(QUEUE_KEY);
      if (data) {
        this.queue = JSON.parse(data);
      }
    } catch (e) {
      this.queue = [];
    }
  }

  private saveQueue() {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(this.queue));
    } catch (e) {
      console.error('[OfflineQueue] Failed to save queue to localStorage', e);
    }
  }

  public enqueue(type: QueuedAction['type'], payload: any): QueuedAction {
    const action: QueuedAction = {
      id: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      payload,
      timestamp: Date.now(),
      retries: 0,
    };
    this.queue.push(action);
    this.saveQueue();
    this.notify();
    console.log(`[OfflineQueue] Enqueued action [${type}] ID: ${action.id}`);
    return action;
  }

  public getPendingCount(): number {
    return this.queue.length;
  }

  public getQueue(): QueuedAction[] {
    return [...this.queue];
  }

  public async syncQueue(): Promise<{ synced: number; failed: number }> {
    if (this.isSyncing || this.queue.length === 0) {
      return { synced: 0, failed: 0 };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      console.log('[OfflineQueue] Device is currently offline. Skipping sync.');
      return { synced: 0, failed: this.queue.length };
    }

    if (!this.syncHandler) {
      console.warn('[OfflineQueue] No sync handler registered yet.');
      return { synced: 0, failed: this.queue.length };
    }

    this.isSyncing = true;
    let synced = 0;
    let failed = 0;
    const remaining: QueuedAction[] = [];

    for (const action of this.queue) {
      try {
        await this.syncHandler(action);
        synced++;
        console.log(`[OfflineQueue] Successfully synced action ${action.id}`);
      } catch (err) {
        console.warn(`[OfflineQueue] Failed to sync action ${action.id}, will retry`, err);
        action.retries += 1;
        remaining.push(action);
        failed++;
      }
    }

    this.queue = remaining;
    this.saveQueue();
    this.isSyncing = false;
    this.notify();
    return { synced, failed };
  }
}

export const offlineQueue = new OfflineQueueService();
