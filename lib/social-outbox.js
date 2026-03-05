import AsyncStorage from '@react-native-async-storage/async-storage';

import { createPostComment, setPostLikeState } from '@/lib/db/social';

const OUTBOX_KEY = 'petcare.social.outbox.v1';

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

async function loadQueue() {
  try {
    const raw = await AsyncStorage.getItem(OUTBOX_KEY);
    if (!raw) return [];
    return toArray(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function saveQueue(queue) {
  await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(toArray(queue)));
}

function normalizeAction(action) {
  const base = {
    id: String(action?.id || `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`),
    type: String(action?.type || '').trim(),
    uid: String(action?.uid || '').trim(),
    postId: String(action?.postId || '').trim(),
    createdAt: Number(action?.createdAt || Date.now()),
  };
  if (base.type === 'set_like') {
    return {
      ...base,
      desiredLiked: !!action?.desiredLiked,
    };
  }
  if (base.type === 'create_comment') {
    return {
      ...base,
      text: String(action?.text || '').trim().slice(0, 2000),
      userName: String(action?.userName || 'PetCare User').trim().slice(0, 60),
      clientId: String(action?.clientId || '').trim().slice(0, 120),
    };
  }
  return base;
}

function isValidAction(action) {
  if (!action?.type || !action.uid || !action.postId) return false;
  if (action.type === 'set_like') return true;
  if (action.type === 'create_comment') return !!action.text;
  return false;
}

function isRetryableError(err) {
  const code = String(err?.code || '').toLowerCase();
  if (['permission-denied', 'unauthenticated', 'invalid-argument', 'not-found'].includes(code)) {
    return false;
  }
  return true;
}

export async function enqueueSocialOutboxAction(actionInput) {
  const action = normalizeAction(actionInput);
  if (!isValidAction(action)) return false;

  const queue = await loadQueue();
  let nextQueue = queue;

  if (action.type === 'set_like') {
    const deduped = queue.filter(
      (item) => !(item?.type === 'set_like' && item?.uid === action.uid && item?.postId === action.postId)
    );
    nextQueue = [...deduped, action];
  } else {
    nextQueue = [...queue, action];
  }

  await saveQueue(nextQueue);
  return true;
}

export async function flushSocialOutbox(uid = null) {
  const queue = await loadQueue();
  if (queue.length === 0) return { total: 0, flushed: 0, pending: 0 };

  const remaining = [];
  let flushed = 0;

  for (const raw of queue) {
    const action = normalizeAction(raw);
    if (!isValidAction(action)) {
      continue;
    }
    if (uid && action.uid !== uid) {
      remaining.push(action);
      continue;
    }
    try {
      if (action.type === 'set_like') {
        await setPostLikeState(action.postId, action.uid, action.desiredLiked);
        flushed += 1;
        continue;
      }
      if (action.type === 'create_comment') {
        await createPostComment(action.postId, action.uid, {
          text: action.text,
          userName: action.userName,
          clientId: action.clientId,
        });
        flushed += 1;
        continue;
      }
      remaining.push(action);
    } catch (err) {
      if (isRetryableError(err)) {
        remaining.push(action);
      }
    }
  }

  await saveQueue(remaining);
  return { total: queue.length, flushed, pending: remaining.length };
}
