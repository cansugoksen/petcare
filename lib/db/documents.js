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

function documentsCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'documents');
}

function documentDoc(uid, petId, documentId) {
  return doc(firestore, 'users', uid, 'pets', petId, 'documents', documentId);
}

export function subscribeDocuments(uid, petId, callback, onError) {
  const q = query(documentsCol(uid, petId), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function createDocument(uid, petId, payload) {
  const ref = await addDoc(documentsCol(uid, petId), {
    ...payload,
    ocrStatus: payload?.ocrStatus || 'pending',
    detections: payload?.detections || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getDocument(uid, petId, documentId) {
  const snap = await getDoc(documentDoc(uid, petId, documentId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateDocument(uid, petId, documentId, payload) {
  await updateDoc(documentDoc(uid, petId, documentId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteDocument(uid, petId, documentId) {
  await deleteDoc(documentDoc(uid, petId, documentId));
}
