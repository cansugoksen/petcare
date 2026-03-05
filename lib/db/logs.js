import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';

import { firestore } from '@/lib/firebase';

function logsCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'logs');
}

function logDoc(uid, petId, logId) {
  return doc(firestore, 'users', uid, 'pets', petId, 'logs', logId);
}

export function subscribeHealthLogs(uid, petId, callback, onError) {
  const q = query(logsCol(uid, petId), orderBy('loggedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function createHealthLogDoc(uid, petId, payload) {
  const ref = await addDoc(logsCol(uid, petId), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getHealthLog(uid, petId, logId) {
  const snap = await getDoc(logDoc(uid, petId, logId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateHealthLogDoc(uid, petId, logId, payload) {
  await updateDoc(logDoc(uid, petId, logId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteHealthLogDoc(uid, petId, logId) {
  await deleteDoc(logDoc(uid, petId, logId));
}
