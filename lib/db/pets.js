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

function petsCol(uid) {
  return collection(firestore, 'users', uid, 'pets');
}

function petDoc(uid, petId) {
  return doc(firestore, 'users', uid, 'pets', petId);
}

export function subscribePets(uid, callback, onError) {
  const q = query(petsCol(uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export function subscribePet(uid, petId, callback, onError) {
  return onSnapshot(
    petDoc(uid, petId),
    (snap) => callback(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError
  );
}

export async function createPet(uid, pet) {
  const ref = await addDoc(petsCol(uid), {
    ...pet,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updatePet(uid, petId, patch) {
  await updateDoc(petDoc(uid, petId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function getPet(uid, petId) {
  const snap = await getDoc(petDoc(uid, petId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function deletePetDoc(uid, petId) {
  await deleteDoc(petDoc(uid, petId));
}
