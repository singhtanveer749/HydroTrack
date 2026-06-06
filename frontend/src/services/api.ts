const API_BASE = 'http://localhost:5000/api';

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

export interface OfflineLog {
  id?: string;
  type: 'water' | 'sleep' | 'exercise';
  amount: number;
  unit: string;
  date: string;
  notes?: string;
  offline?: boolean;
}

export function queueOfflineLog(log: OfflineLog): OfflineLog {
  const queueJson = localStorage.getItem('offline-logs-queue');
  const queue: OfflineLog[] = queueJson ? JSON.parse(queueJson) : [];
  const tempLog: OfflineLog = {
    ...log,
    id: `temp_${Date.now()}`,
    offline: true
  };
  queue.push(tempLog);
  localStorage.setItem('offline-logs-queue', JSON.stringify(queue));
  return tempLog;
}

export function getOfflineLogs(): OfflineLog[] {
  const queueJson = localStorage.getItem('offline-logs-queue');
  return queueJson ? JSON.parse(queueJson) : [];
}

export async function syncOfflineLogs(): Promise<number> {
  const queue = getOfflineLogs();
  if (queue.length === 0) return 0;

  console.log(`[Offline Sync] Syncing ${queue.length} logs...`);
  let successCount = 0;

  for (const log of queue) {
    try {
      const response = await fetch(`${API_BASE}/habits`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          type: log.type,
          amount: log.amount,
          unit: log.unit,
          date: log.date,
          notes: log.notes
        })
      });

      if (response.ok) {
        successCount++;
      } else {
        break; // Stop and retry later on subsequent connection cycles
      }
    } catch (error) {
      console.error('[Offline Sync] Connect failed during sync:', error);
      break;
    }
  }

  const remaining = getOfflineLogs().slice(successCount);
  if (remaining.length === 0) {
    localStorage.removeItem('offline-logs-queue');
  } else {
    localStorage.setItem('offline-logs-queue', JSON.stringify(remaining));
  }

  return successCount;
}

// Automatically sync when browser connection recovers
if (typeof window !== 'undefined') {
  window.addEventListener('online', async () => {
    const synced = await syncOfflineLogs();
    if (synced > 0) {
      window.dispatchEvent(new CustomEvent('offline-sync-completed', { detail: synced }));
    }
  });
}

// Export API layers
export const api = {
  // Auth API
  async login(payload: any) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    return data;
  },

  async register(payload: any) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    return data;
  },

  async getProfile() {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch profile');
    return res.json();
  },

  // Habits API
  async createHabit(log: OfflineLog) {
    if (!navigator.onLine) {
      const queued = queueOfflineLog(log);
      return queued;
    }

    try {
      const res = await fetch(`${API_BASE}/habits`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(log)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create log');
      return data;
    } catch (error) {
      // Offline fallback in case API endpoint is unreachable
      console.warn('[Network Error] Queuing log offline...', error);
      return queueOfflineLog(log);
    }
  },

  async getHabits() {
    // Merge server logs and offline queued logs
    let serverLogs: any[] = [];
    if (navigator.onLine) {
      try {
        const res = await fetch(`${API_BASE}/habits`, { headers: getHeaders() });
        if (res.ok) {
          serverLogs = await res.json();
        }
      } catch (e) {
        console.warn('Could not reach backend, showing offline logs only', e);
      }
    }
    const offlineLogs = getOfflineLogs().map(log => ({
      ...log,
      _id: log.id,
      offline: true
    }));
    return [...offlineLogs, ...serverLogs];
  },

  async getStats() {
    // Default mock stats in case we are offline
    let stats = {
      waterToday: 0,
      sleepToday: 0,
      exerciseToday: 0,
      streak: { currentStreak: 0, bestStreak: 0 }
    };

    // Aggregate stats from offline log queue first
    const offlineQueue = getOfflineLogs();
    offlineQueue.forEach(log => {
      const logDate = new Date(log.date).toDateString();
      const today = new Date().toDateString();
      if (logDate === today) {
        if (log.type === 'water') stats.waterToday += log.amount;
        else if (log.type === 'sleep') stats.sleepToday += log.amount;
        else if (log.type === 'exercise') stats.exerciseToday += log.amount;
      }
    });

    if (navigator.onLine) {
      try {
        const res = await fetch(`${API_BASE}/habits/stats`, { headers: getHeaders() });
        if (res.ok) {
          const serverStats = await res.json();
          stats.waterToday += serverStats.waterToday;
          stats.sleepToday = serverStats.sleepToday || stats.sleepToday;
          stats.exerciseToday += serverStats.exerciseToday;
          stats.streak = serverStats.streak;
        }
      } catch (err) {
        console.warn('API error fetching stats, utilizing local calculations', err);
      }
    }

    return stats;
  },

  async deleteHabit(id: string) {
    if (id.startsWith('temp_')) {
      // Delete from local queue
      const queue = getOfflineLogs().filter(log => log.id !== id);
      localStorage.setItem('offline-logs-queue', JSON.stringify(queue));
      return { message: 'Offline log deleted' };
    }
    const res = await fetch(`${API_BASE}/habits/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to delete log');
    return res.json();
  },

  // Challenges API
  async createChallenge(challenge: any) {
    const res = await fetch(`${API_BASE}/challenges`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(challenge)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create challenge');
    return data;
  },

  async getChallenges() {
    try {
      const res = await fetch(`${API_BASE}/challenges`, { headers: getHeaders() });
      if (!res.ok) return [];
      return res.json();
    } catch (e) {
      // Offline fallback
      return [];
    }
  },

  async deleteChallenge(id: string) {
    const res = await fetch(`${API_BASE}/challenges/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) throw new Error('Failed to delete challenge');
    return res.json();
  },

  // Notifications/Admin stats API
  async getAdminStats() {
    const res = await fetch(`${API_BASE}/notifications/stats`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to fetch admin stats');
    return res.json();
  },

  async sendNotification(message: string) {
    const res = await fetch(`${API_BASE}/notifications/broadcast`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to broadcast notification');
    return data;
  },

  async getVapidPublicKey() {
    const res = await fetch(`${API_BASE}/notifications/vapid-public-key`);
    if (!res.ok) throw new Error('Failed to fetch VAPID public key');
    return res.json();
  },

  async subscribePush(subscription: any) {
    const res = await fetch(`${API_BASE}/notifications/subscribe`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ subscription })
    });
    return res.json();
  },

  async getNotifications() {
    try {
      const res = await fetch(`${API_BASE}/notifications`, { headers: getHeaders() });
      if (!res.ok) return [];
      return res.json();
    } catch (e) {
      return [];
    }
  }
};
