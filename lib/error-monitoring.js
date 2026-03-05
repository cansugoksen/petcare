import { addDoc, collection, serverTimestamp } from 'firebase/firestore';

import { firestore } from '@/lib/firebase';

let activeUid = null;
let initialized = false;
let originalGlobalHandler = null;
let sentryClient = null;
let sentryInitAttempted = false;

function nowIso() {
  try {
    return new Date().toISOString();
  } catch {
    return '';
  }
}

function normalizeError(errorLike) {
  if (!errorLike) {
    return { name: 'Error', message: 'Unknown error', stack: null };
  }
  if (errorLike instanceof Error) {
    return {
      name: errorLike.name || 'Error',
      message: String(errorLike.message || 'Unknown error'),
      stack: typeof errorLike.stack === 'string' ? errorLike.stack.slice(0, 8000) : null,
    };
  }
  return {
    name: typeof errorLike === 'object' && errorLike?.name ? String(errorLike.name) : 'Error',
    message: typeof errorLike === 'string' ? errorLike : JSON.stringify(errorLike).slice(0, 4000),
    stack: null,
  };
}

function sanitizeContext(context = {}) {
  const output = {};
  const keys = Object.keys(context || {}).slice(0, 30);
  keys.forEach((key) => {
    const value = context[key];
    if (value == null) {
      output[key] = null;
      return;
    }
    if (typeof value === 'string') {
      output[key] = value.slice(0, 1000);
      return;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      output[key] = value;
      return;
    }
    output[key] = JSON.stringify(value).slice(0, 2000);
  });
  return output;
}

function clientErrorsCol(uid) {
  return collection(firestore, 'users', uid, 'clientErrors');
}

export function setErrorMonitoringUser(uid) {
  activeUid = uid || null;
  if (sentryClient?.setUser) {
    sentryClient.setUser(activeUid ? { id: activeUid } : null);
  }
}

export async function captureError(errorLike, context = {}) {
  const normalized = normalizeError(errorLike);
  if (sentryClient?.captureException) {
    try {
      sentryClient.captureException(errorLike instanceof Error ? errorLike : new Error(normalized.message), {
        tags: {
          source: String(context?.source || 'app'),
          isFatal: String(!!context?.isFatal),
        },
        extra: sanitizeContext(context),
      });
    } catch {
      // Sentry optional; never block app flow.
    }
  }

  const payload = {
    name: normalized.name,
    message: normalized.message,
    stack: normalized.stack,
    context: sanitizeContext(context),
    isFatal: !!context?.isFatal,
    platform: context?.platform || null,
    appVersion: context?.appVersion || null,
    createdAt: serverTimestamp(),
    createdAtIso: nowIso(),
  };

  if (!activeUid) {
    console.error('[error-monitoring][no-user]', payload);
    return;
  }

  try {
    await addDoc(clientErrorsCol(activeUid), payload);
  } catch (writeErr) {
    console.error('[error-monitoring][write-failed]', writeErr);
  }
}

export async function initSentryMonitoring({ dsn = null, environment = 'production' } = {}) {
  if (sentryInitAttempted) return !!sentryClient;
  sentryInitAttempted = true;

  const safeDsn = String(dsn || '').trim();
  if (!safeDsn) {
    return false;
  }

  try {
    const Sentry = await import('@sentry/react-native');
    Sentry.init({
      dsn: safeDsn,
      environment: String(environment || 'production'),
      enableAutoSessionTracking: true,
      tracesSampleRate: 0.1,
    });
    if (activeUid) {
      Sentry.setUser({ id: activeUid });
    }
    sentryClient = Sentry;
    return true;
  } catch (err) {
    console.warn('[error-monitoring][sentry-init-skipped]', err?.message || err);
    return false;
  }
}

export function initGlobalErrorMonitoring(contextFactory = () => ({})) {
  if (initialized) return;
  initialized = true;

  try {
    if (global.ErrorUtils?.getGlobalHandler && global.ErrorUtils?.setGlobalHandler) {
      originalGlobalHandler = global.ErrorUtils.getGlobalHandler();
      global.ErrorUtils.setGlobalHandler((error, isFatal) => {
        captureError(error, {
          source: 'global_error_handler',
          isFatal: !!isFatal,
          ...contextFactory(),
        });
        if (typeof originalGlobalHandler === 'function') {
          originalGlobalHandler(error, isFatal);
        }
      });
    }
  } catch (err) {
    console.error('[error-monitoring][handler-setup-failed]', err);
  }

  try {
    const prevUnhandled = globalThis.onunhandledrejection;
    globalThis.onunhandledrejection = (event) => {
      const reason = event?.reason || event;
      captureError(reason, {
        source: 'unhandled_rejection',
        isFatal: false,
        ...contextFactory(),
      });
      if (typeof prevUnhandled === 'function') {
        prevUnhandled(event);
      }
    };
  } catch (err) {
    console.error('[error-monitoring][rejection-handler-failed]', err);
  }
}
