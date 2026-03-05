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

function weightsCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'weights');
}

function weightDoc(uid, petId, entryId) {
  return doc(firestore, 'users', uid, 'pets', petId, 'weights', entryId);
}

export function subscribeWeights(uid, petId, callback, onError) {
  const q = query(weightsCol(uid, petId), orderBy('measuredAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function createWeightEntryDoc(uid, petId, payload) {
  const ref = await addDoc(weightsCol(uid, petId), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getWeightEntry(uid, petId, entryId) {
  const snap = await getDoc(weightDoc(uid, petId, entryId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateWeightEntryDoc(uid, petId, entryId, payload) {
  await updateDoc(weightDoc(uid, petId, entryId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteWeightEntryDoc(uid, petId, entryId) {
  await deleteDoc(weightDoc(uid, petId, entryId));
}
