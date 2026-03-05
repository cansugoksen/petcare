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

function expensesCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'expenses');
}

function expenseDoc(uid, petId, expenseId) {
  return doc(firestore, 'users', uid, 'pets', petId, 'expenses', expenseId);
}

export function subscribeExpenses(uid, petId, callback, onError) {
  const q = query(expensesCol(uid, petId), orderBy('expenseDate', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function createExpenseDoc(uid, petId, payload) {
  const ref = await addDoc(expensesCol(uid, petId), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getExpense(uid, petId, expenseId) {
  const snap = await getDoc(expenseDoc(uid, petId, expenseId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateExpenseDoc(uid, petId, expenseId, payload) {
  await updateDoc(expenseDoc(uid, petId, expenseId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteExpenseDoc(uid, petId, expenseId) {
  await deleteDoc(expenseDoc(uid, petId, expenseId));
}
