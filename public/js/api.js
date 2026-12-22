import { ApiError } from './api-error.js';

export { ApiError };

export function isStaticMode() {
  if (typeof window !== 'undefined') {
    if (window.__CAT_MODE__ === 'static') return true;
    if (window.__CAT_MODE__ === 'server') return false;
    if (window.location?.protocol === 'file:') return true;
    if (typeof window.location?.hostname === 'string' && window.location.hostname.endsWith('.github.io')) {
      return true;
    }
  }
  return false;
}

let browserApiPromise = null;

async function getBrowserApi() {
  if (!browserApiPromise) {
    browserApiPromise = import('./browser-db.js').then((mod) => mod.getDefaultBrowserApi());
  }
  return browserApiPromise;
}

async function request(path, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  const res = await fetch(path, config);
  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    throw new ApiError(data.error || `HTTP ${res.status}`, res.status, data);
  }
  return data;
}

export const api = {
  isStaticMode,
  getBootstrap: async () =>
    isStaticMode() ? (await getBrowserApi()).getBootstrap() : request('/api/bootstrap'),
  updateSettings: async (patch) =>
    isStaticMode()
      ? (await getBrowserApi()).updateSettings(patch)
      : request('/api/settings', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        }),
  createPackage: async (payload) =>
    isStaticMode()
      ? (await getBrowserApi()).createPackage(payload)
      : request('/api/packages', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  importPackage: async (packageId, payload) =>
    isStaticMode()
      ? (await getBrowserApi()).importPackage(packageId, payload)
      : request(`/api/packages/${packageId}/import`, {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  clearPackageQuestions: async (packageId) =>
    isStaticMode()
      ? (await getBrowserApi()).clearPackageQuestions(packageId)
      : request(`/api/packages/${packageId}/questions`, {
          method: 'DELETE',
        }),
  restoreSandbox: async () =>
    isStaticMode()
      ? (await getBrowserApi()).restoreSandbox()
      : request('/api/packages/sandbox/restore', {
          method: 'POST',
          body: '{}',
        }),
  startAttempt: async (payload) =>
    isStaticMode()
      ? (await getBrowserApi()).startAttempt(payload)
      : request('/api/attempts', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  getAttempt: async (attemptId) =>
    isStaticMode() ? (await getBrowserApi()).getAttempt(attemptId) : request(`/api/attempts/${attemptId}`),
  saveAnswer: async (attemptId, payload) =>
    isStaticMode()
      ? (await getBrowserApi()).saveAnswer(attemptId, payload)
      : request(`/api/attempts/${attemptId}/answer`, {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  navigateAttempt: async (attemptId, payload) =>
    isStaticMode()
      ? (await getBrowserApi()).navigateAttempt(attemptId, payload)
      : request(`/api/attempts/${attemptId}/navigate`, {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  flagQuestion: async (attemptId, payload) =>
    isStaticMode()
      ? (await getBrowserApi()).flagQuestion(attemptId, payload)
      : request(`/api/attempts/${attemptId}/flag`, {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  getPracticeOptions: async () =>
    isStaticMode() ? (await getBrowserApi()).getPracticeOptions() : request('/api/practice-options'),
  finishAttempt: async (attemptId, payload) =>
    isStaticMode()
      ? (await getBrowserApi()).finishAttempt(attemptId, payload)
      : request(`/api/attempts/${attemptId}/finish`, {
          method: 'POST',
          body: JSON.stringify(payload || {}),
        }),
  getAttemptResult: async (attemptId) =>
    isStaticMode()
      ? (await getBrowserApi()).getAttemptResult(attemptId)
      : request(`/api/attempts/${attemptId}/result`),
  getHistory: async () =>
    isStaticMode() ? (await getBrowserApi()).getHistory() : request('/api/history'),
  deleteAttempt: async (attemptId) =>
    isStaticMode()
      ? (await getBrowserApi()).deleteAttempt(attemptId)
      : request(`/api/attempts/${attemptId}`, {
          method: 'DELETE',
        }),
  exportBackup: async () => {
    if (!isStaticMode()) {
      throw new ApiError('Export Backup JSON hanya tersedia pada mode browser statis.', 400);
    }
    return (await getBrowserApi()).exportBackup();
  },
  importBackup: async (data) => {
    if (!isStaticMode()) {
      throw new ApiError('Import Backup JSON hanya tersedia pada mode browser statis.', 400);
    }
    return (await getBrowserApi()).importBackup(data);
  },
};
