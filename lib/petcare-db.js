import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import {
  createPet as createPetDb,
  deletePetDoc,
  getPet as getPetDb,
  subscribePet as subscribePetDb,
  subscribePets as subscribePetsDb,
  updatePet as updatePetDb,
} from '@/lib/db/pets';
import {
  createReminderDoc,
  deleteReminderDoc,
  getReminder as getReminderDb,
  subscribeReminders as subscribeRemindersDb,
  updateReminderDoc,
} from '@/lib/db/reminders';
import {
  createExpenseDoc,
  deleteExpenseDoc,
  getExpense as getExpenseDb,
  subscribeExpenses as subscribeExpensesDb,
  updateExpenseDoc,
} from '@/lib/db/expenses';
import {
  createHealthLogDoc,
  deleteHealthLogDoc,
  getHealthLog as getHealthLogDb,
  subscribeHealthLogs as subscribeHealthLogsDb,
  updateHealthLogDoc,
} from '@/lib/db/logs';
import {
  createWeightEntryDoc,
  deleteWeightEntryDoc,
  getWeightEntry as getWeightEntryDb,
  subscribeWeights as subscribeWeightsDb,
  updateWeightEntryDoc,
} from '@/lib/db/weights';
import {
  acceptPetInviteCode as acceptPetInviteCodeDb,
  createPetInviteCode as createPetInviteCodeDb,
  getFirstAccessiblePetId as getFirstAccessiblePetIdDb,
  subscribeSharedPet as subscribeSharedPetDb,
  subscribeSharedPetMembers as subscribeSharedPetMembersDb,
  subscribeSharedPetMemberships as subscribeSharedPetMembershipsDb,
} from '@/lib/db/shared-pets';
import { firestore } from '@/lib/firebase';

const DATA_SYNC_OUTBOX_KEY = 'petcare.data-sync-outbox.v1';

function isRetryableSyncError(err) {
  const code = String(err?.code || '').toLowerCase();
  if (['permission-denied', 'unauthenticated', 'invalid-argument', 'not-found'].includes(code)) {
    return false;
  }
  return true;
}

function toDataSyncAction(action) {
  return {
    id: String(action?.id || `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`),
    type: String(action?.type || '').trim(),
    uid: String(action?.uid || '').trim(),
    petId: String(action?.petId || '').trim(),
    targetId: action?.targetId ? String(action.targetId).trim() : null,
    payload: action?.payload || null,
    createdAt: Number(action?.createdAt || Date.now()),
  };
}

function isValidDataSyncAction(action) {
  if (!action?.type || !action?.uid || !action?.petId) return false;
  return true;
}

async function loadDataSyncQueue() {
  try {
    const raw = await AsyncStorage.getItem(DATA_SYNC_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveDataSyncQueue(queue) {
  await AsyncStorage.setItem(DATA_SYNC_OUTBOX_KEY, JSON.stringify(Array.isArray(queue) ? queue : []));
}

async function enqueueDataSyncAction(actionInput) {
  const action = toDataSyncAction(actionInput);
  if (!isValidDataSyncAction(action)) return false;
  const queue = await loadDataSyncQueue();

  const dedupeTypes = new Set(['pet_update', 'reminder_update', 'weight_update', 'log_update', 'expense_update']);
  let nextQueue = queue;
  if (dedupeTypes.has(action.type) && action.targetId) {
    nextQueue = queue.filter(
      (row) =>
        !(
          row?.type === action.type &&
          row?.uid === action.uid &&
          row?.petId === action.petId &&
          String(row?.targetId || '') === String(action.targetId || '')
        )
    );
  }
  nextQueue.push(action);
  await saveDataSyncQueue(nextQueue);
  return true;
}

function userDoc(uid) {
  return doc(firestore, 'users', uid);
}

function petsCol(uid) {
  return collection(firestore, 'users', uid, 'pets');
}

function petDoc(uid, petId) {
  return doc(firestore, 'users', uid, 'pets', petId);
}

function remindersCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'reminders');
}

function weightsCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'weights');
}

function logsCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'logs');
}

function expensesCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'expenses');
}

function documentsCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'documents');
}

function eventsCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'events');
}

function eventDoc(uid, petId, eventId) {
  return doc(firestore, 'users', uid, 'pets', petId, 'events', eventId);
}

function qrProfileDoc(uid, petId) {
  return doc(firestore, 'users', uid, 'pets', petId, 'qrProfile', 'default');
}

function deviceTokensCol(uid) {
  return collection(firestore, 'users', uid, 'deviceTokens');
}

function publicPetProfileDoc(publicToken) {
  return doc(firestore, 'publicPetProfiles', publicToken);
}

export async function ensureUserDoc(uid, extra = {}) {
  if (!uid) return;

  const existingSnap = await getDoc(userDoc(uid));
  const existing = existingSnap.exists() ? existingSnap.data() : null;

  await setDoc(
    userDoc(uid),
    {
      uid,
      email: extra?.email ?? existing?.email ?? null,
      displayName: extra?.displayName ?? existing?.displayName ?? null,
      photoURL: extra?.photoURL ?? existing?.photoURL ?? null,
      isAnonymous: typeof extra?.isAnonymous === 'boolean' ? extra.isAnonymous : !!existing?.isAnonymous,
      providerIds: Array.isArray(extra?.providerIds) ? extra.providerIds : existing?.providerIds || [],
      ...extra,
      createdAt: existing?.createdAt || serverTimestamp(),
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function updateUserPlan(uid, patch) {
  if (!uid) return;
  await setDoc(
    userDoc(uid),
    {
      ...patch,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeUserDoc(uid, callback, onError) {
  if (!uid) {
    callback?.(null);
    return () => {};
  }

  return onSnapshot(
    userDoc(uid),
    (snap) => callback(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError
  );
}

// Shared pets model helpers (V2.1 draft)
export function subscribeSharedPetMemberships(uid, callback, onError) {
  return subscribeSharedPetMembershipsDb(uid, callback, onError);
}

export function subscribeSharedPet(petId, callback, onError) {
  return subscribeSharedPetDb(petId, callback, onError);
}

export function subscribeSharedPetMembers(petId, callback, onError) {
  return subscribeSharedPetMembersDb(petId, callback, onError);
}

export async function getFirstAccessiblePetId(uid) {
  return getFirstAccessiblePetIdDb(uid);
}

export async function createPetInviteCode({ petId, createdByUid, role = 'family', expiresAt = null }) {
  return createPetInviteCodeDb({ petId, createdByUid, role, expiresAt });
}

export async function acceptPetInviteCode({ uid, inviteCode, displayName = null }) {
  return acceptPetInviteCodeDb({ uid, inviteCode, displayName });
}
export function subscribePets(uid, callback, onError) {
  return subscribePetsDb(uid, callback, onError);
}

export function subscribePet(uid, petId, callback, onError) {
  return subscribePetDb(uid, petId, callback, onError);
}

export async function createPet(uid, pet) {
  return createPetDb(uid, pet);
}

export async function updatePet(uid, petId, patch) {
  try {
    await updatePetDb(uid, petId, patch);
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'pet_update', uid, petId, targetId: petId, payload: patch }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export async function deletePet(uid, petId) {
  const reminderSnap = await getDocs(remindersCol(uid, petId));
  await Promise.all(reminderSnap.docs.map((d) => deleteDoc(d.ref)));

  const weightSnap = await getDocs(weightsCol(uid, petId));
  await Promise.all(weightSnap.docs.map((d) => deleteDoc(d.ref)));

  const logSnap = await getDocs(logsCol(uid, petId));
  await Promise.all(logSnap.docs.map((d) => deleteDoc(d.ref)));

  const expenseSnap = await getDocs(expensesCol(uid, petId));
  await Promise.all(expenseSnap.docs.map((d) => deleteDoc(d.ref)));

  const eventSnap = await getDocs(eventsCol(uid, petId));
  await Promise.all(eventSnap.docs.map((d) => deleteDoc(d.ref)));

  const documentSnap = await getDocs(documentsCol(uid, petId));
  await Promise.all(documentSnap.docs.map((d) => deleteDoc(d.ref)));

  await deletePetDoc(uid, petId);
}

export async function getPet(uid, petId) {
  return getPetDb(uid, petId);
}

export function subscribePetQrProfile(uid, petId, callback, onError) {
  return onSnapshot(
    qrProfileDoc(uid, petId),
    (snap) => callback(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError
  );
}

export async function upsertPetQrProfile(uid, petId, payload) {
  await setDoc(
    qrProfileDoc(uid, petId),
    {
      ...payload,
      updatedAt: serverTimestamp(),
      createdAt: payload?.createdAt || serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribePublicPetProfile(publicToken, callback, onError) {
  if (!publicToken) {
    callback?.(null);
    return () => {};
  }

  return onSnapshot(
    publicPetProfileDoc(publicToken),
    (snap) => callback(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError
  );
}

export async function upsertPublicPetProfileSnapshot(publicToken, payload) {
  if (!publicToken) throw new Error('publicToken gerekli.');
  if (!payload?.ownerUid) throw new Error('ownerUid gerekli.');
  await setDoc(
    publicPetProfileDoc(publicToken),
    {
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeReminders(uid, petId, callback, onError) {
  return subscribeRemindersDb(uid, petId, callback, onError);
}

export async function createReminder(uid, petId, reminder) {
  const reminderId = await createReminderDoc(uid, petId, reminder);
  await upsertTimelineEvent(uid, petId, buildReminderEvent(reminderId, reminder));
  return reminderId;
}

export async function updateReminder(uid, petId, reminderId, patch) {
  try {
    await updateReminderDoc(uid, petId, reminderId, patch);
    const latest = await getReminderDb(uid, petId, reminderId);
    if (latest) {
      await upsertTimelineEvent(uid, petId, buildReminderEvent(reminderId, latest));
    }
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'reminder_update', uid, petId, targetId: reminderId, payload: patch }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export async function deleteReminder(uid, petId, reminderId) {
  try {
    await deleteReminderDoc(uid, petId, reminderId);
    await deleteTimelineEvent(uid, petId, 'reminder', reminderId);
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'reminder_delete', uid, petId, targetId: reminderId }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export async function getReminder(uid, petId, reminderId) {
  return getReminderDb(uid, petId, reminderId);
}

export function subscribeWeights(uid, petId, callback, onError) {
  return subscribeWeightsDb(uid, petId, callback, onError);
}

export async function createWeightEntry(uid, petId, payload) {
  const entryId = await createWeightEntryDoc(uid, petId, payload);
  await upsertTimelineEvent(uid, petId, buildWeightEvent(entryId, payload));
  return entryId;
}

export async function getWeightEntry(uid, petId, entryId) {
  return getWeightEntryDb(uid, petId, entryId);
}

export async function updateWeightEntry(uid, petId, entryId, payload) {
  try {
    await updateWeightEntryDoc(uid, petId, entryId, payload);
    await upsertTimelineEvent(uid, petId, buildWeightEvent(entryId, payload));
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'weight_update', uid, petId, targetId: entryId, payload }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export async function deleteWeightEntry(uid, petId, entryId) {
  try {
    await deleteWeightEntryDoc(uid, petId, entryId);
    await deleteTimelineEvent(uid, petId, 'weight', entryId);
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'weight_delete', uid, petId, targetId: entryId }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export function subscribeHealthLogs(uid, petId, callback, onError) {
  return subscribeHealthLogsDb(uid, petId, callback, onError);
}

export async function createHealthLog(uid, petId, payload) {
  const logId = await createHealthLogDoc(uid, petId, payload);
  await upsertTimelineEvent(uid, petId, buildLogEvent(logId, payload));
  return logId;
}

export async function getHealthLog(uid, petId, logId) {
  return getHealthLogDb(uid, petId, logId);
}

export async function updateHealthLog(uid, petId, logId, payload) {
  try {
    await updateHealthLogDoc(uid, petId, logId, payload);
    await upsertTimelineEvent(uid, petId, buildLogEvent(logId, payload));
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'log_update', uid, petId, targetId: logId, payload }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export async function deleteHealthLog(uid, petId, logId) {
  try {
    await deleteHealthLogDoc(uid, petId, logId);
    await deleteTimelineEvent(uid, petId, 'log', logId);
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'log_delete', uid, petId, targetId: logId }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export function subscribeTimelineEvents(uid, petId, callback, onError) {
  const q = query(eventsCol(uid, petId), orderBy('occurredAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export function subscribeExpenses(uid, petId, callback, onError) {
  return subscribeExpensesDb(uid, petId, callback, onError);
}

export async function createExpense(uid, petId, payload) {
  const expenseId = await createExpenseDoc(uid, petId, payload);
  await upsertTimelineEvent(uid, petId, buildExpenseEvent(expenseId, payload));
  return expenseId;
}

export async function getExpense(uid, petId, expenseId) {
  return getExpenseDb(uid, petId, expenseId);
}

export async function updateExpense(uid, petId, expenseId, payload) {
  try {
    await updateExpenseDoc(uid, petId, expenseId, payload);
    await upsertTimelineEvent(uid, petId, buildExpenseEvent(expenseId, payload));
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'expense_update', uid, petId, targetId: expenseId, payload }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export async function deleteExpense(uid, petId, expenseId) {
  try {
    await deleteExpenseDoc(uid, petId, expenseId);
    await deleteTimelineEvent(uid, petId, 'expense', expenseId);
  } catch (err) {
    if (!(await enqueueDataSyncAction({ type: 'expense_delete', uid, petId, targetId: expenseId }))) {
      throw err;
    }
    if (!isRetryableSyncError(err)) throw err;
  }
}

export async function saveDeviceToken(uid, tokenRecord) {
  const tokenId = (tokenRecord.token || '').replace(/[/.#[\]\s]/g, '_');
  if (!tokenId) {
    return;
  }

  await setDoc(
    doc(deviceTokensCol(uid), tokenId),
    {
      ...tokenRecord,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeDeviceTokens(uid, callback, onError) {
  const q = query(deviceTokensCol(uid), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

function timelineEventId(type, sourceId) {
  return `${type}_${sourceId}`;
}

async function upsertTimelineEvent(uid, petId, event) {
  if (!event?.type || !event?.sourceRef?.id || !event?.occurredAt) return;
  const eventId = timelineEventId(event.type, event.sourceRef.id);
  await setDoc(
    eventDoc(uid, petId, eventId),
    {
      ...event,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}

async function deleteTimelineEvent(uid, petId, type, sourceId) {
  if (!type || !sourceId) return;
  await deleteDoc(eventDoc(uid, petId, timelineEventId(type, sourceId)));
}

function buildReminderEvent(reminderId, reminder) {
  const subtype = reminder?.type || null;
  const title = reminder?.title || reminderTypeLabel(subtype) || 'Hatırlatma';
  const repeat = reminder?.repeatType ? ` • ${repeatTypeLabel(reminder.repeatType)}` : '';
  return {
    type: 'reminder',
    subtype,
    occurredAt: reminder?.dueDate || null,
    sourceRef: { collection: 'reminders', id: reminderId },
    title,
    summary: `${reminderTypeLabel(subtype) || 'Hatırlatma'}${repeat}`,
    status: reminder?.active ? 'active' : 'inactive',
    meta: {
      dueDate: reminder?.dueDate || null,
      repeatType: reminder?.repeatType || 'none',
      customDaysInterval: reminder?.customDaysInterval || null,
    },
  };
}

function buildWeightEvent(entryId, entry) {
  const valueKg = Number(entry?.valueKg ?? entry?.weight ?? 0);
  return {
    type: 'weight',
    subtype: null,
    occurredAt: entry?.measuredAt || null,
    sourceRef: { collection: 'weights', id: entryId },
    title: 'Kilo Kaydı',
    summary: Number.isFinite(valueKg) ? `${valueKg} kg ölçüldü` : 'Kilo kaydı eklendi',
    valueKg: Number.isFinite(valueKg) ? valueKg : null,
    meta: {
      note: entry?.note || null,
    },
  };
}

function buildLogEvent(logId, log) {
  const tags = Array.isArray(log?.tags) ? log.tags.filter(Boolean) : [];
  const note = String(log?.note || '').trim();
  return {
    type: 'log',
    subtype: null,
    occurredAt: log?.loggedAt || null,
    sourceRef: { collection: 'logs', id: logId },
    title: 'Sağlık Notu',
    summary: note ? note.slice(0, 100) : tags.length ? `${tags.slice(0, 3).join(', ')} gözlemi` : 'Sağlık notu eklendi',
    tags,
    meta: {
      note: note || null,
    },
  };
}

function buildExpenseEvent(expenseId, expense) {
  const amount = Number(expense?.amount || 0);
  const category = expense?.category || 'other';
  return {
    type: 'expense',
    subtype: category,
    occurredAt: expense?.expenseDate || null,
    sourceRef: { collection: 'expenses', id: expenseId },
    title: expense?.title || expenseCategoryLabel(category) || 'Gider',
    summary: `${expenseCategoryLabel(category) || 'Gider'} • ${amount ? formatExpenseAmount(amount, expense?.currency || 'TRY') : 'Kayıt eklendi'}`,
    amount: Number.isFinite(amount) ? amount : 0,
    currency: expense?.currency || 'TRY',
    meta: {
      clinicName: expense?.clinicName || null,
      note: expense?.note || null,
    },
  };
}

function reminderTypeLabel(type) {
  if (type === 'vaccine') return 'Aşı';
  if (type === 'medication') return 'İlaç';
  if (type === 'vetVisit') return 'Veteriner';
  return 'Hatırlatma';
}

function repeatTypeLabel(type) {
  if (type === 'weekly') return 'Haftalık';
  if (type === 'monthly') return 'Aylık';
  if (type === 'yearly') return 'Yıllık';
  if (type === 'customDays') return 'Özel';
  return 'Tek Sefer';
}

function expenseCategoryLabel(category) {
  if (category === 'vet') return 'Veteriner';
  if (category === 'medication') return 'İlaç';
  if (category === 'vaccine') return 'Aşı';
  if (category === 'food') return 'Mama';
  if (category === 'grooming') return 'Bakım';
  return 'Diğer';
}

function formatExpenseAmount(amount, currency = 'TRY') {
  try {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));
  } catch {
    return `${amount}`;
  }
}

async function applyDataSyncAction(action) {
  const uid = action.uid;
  const petId = action.petId;
  const targetId = action.targetId;
  const payload = action.payload || null;

  if (action.type === 'pet_update' && targetId && payload) {
    await updatePetDb(uid, petId, payload);
    return;
  }
  if (action.type === 'reminder_update' && targetId && payload) {
    await updateReminderDoc(uid, petId, targetId, payload);
    const latest = await getReminderDb(uid, petId, targetId);
    if (latest) {
      await upsertTimelineEvent(uid, petId, buildReminderEvent(targetId, latest));
    }
    return;
  }
  if (action.type === 'reminder_delete' && targetId) {
    await deleteReminderDoc(uid, petId, targetId);
    await deleteTimelineEvent(uid, petId, 'reminder', targetId);
    return;
  }
  if (action.type === 'weight_update' && targetId && payload) {
    await updateWeightEntryDoc(uid, petId, targetId, payload);
    await upsertTimelineEvent(uid, petId, buildWeightEvent(targetId, payload));
    return;
  }
  if (action.type === 'weight_delete' && targetId) {
    await deleteWeightEntryDoc(uid, petId, targetId);
    await deleteTimelineEvent(uid, petId, 'weight', targetId);
    return;
  }
  if (action.type === 'log_update' && targetId && payload) {
    await updateHealthLogDoc(uid, petId, targetId, payload);
    await upsertTimelineEvent(uid, petId, buildLogEvent(targetId, payload));
    return;
  }
  if (action.type === 'log_delete' && targetId) {
    await deleteHealthLogDoc(uid, petId, targetId);
    await deleteTimelineEvent(uid, petId, 'log', targetId);
    return;
  }
  if (action.type === 'expense_update' && targetId && payload) {
    await updateExpenseDoc(uid, petId, targetId, payload);
    await upsertTimelineEvent(uid, petId, buildExpenseEvent(targetId, payload));
    return;
  }
  if (action.type === 'expense_delete' && targetId) {
    await deleteExpenseDoc(uid, petId, targetId);
    await deleteTimelineEvent(uid, petId, 'expense', targetId);
  }
}

export async function flushPendingDataSync(uid) {
  if (!uid) return { total: 0, flushed: 0, pending: 0 };
  const queue = await loadDataSyncQueue();
  if (queue.length === 0) return { total: 0, flushed: 0, pending: 0 };

  const remaining = [];
  let flushed = 0;

  for (const row of queue) {
    const action = toDataSyncAction(row);
    if (!isValidDataSyncAction(action)) continue;
    if (action.uid !== uid) {
      remaining.push(action);
      continue;
    }
    try {
      await applyDataSyncAction(action);
      flushed += 1;
    } catch (err) {
      if (isRetryableSyncError(err)) {
        remaining.push(action);
      }
    }
  }

  await saveDataSyncQueue(remaining);
  return { total: queue.length, flushed, pending: remaining.length };
}

export * from '@/lib/db/social';
export * from '@/lib/db/documents';

export { subscribeUpcomingReminders } from '@/lib/db/reminders';

