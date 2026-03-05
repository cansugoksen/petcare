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

function remindersCol(uid, petId) {
  return collection(firestore, 'users', uid, 'pets', petId, 'reminders');
}

function reminderDoc(uid, petId, reminderId) {
  return doc(firestore, 'users', uid, 'pets', petId, 'reminders', reminderId);
}

export function subscribeReminders(uid, petId, callback, onError) {
  const q = query(remindersCol(uid, petId), orderBy('dueDate', 'asc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function createReminderDoc(uid, petId, reminder) {
  const ref = await addDoc(remindersCol(uid, petId), {
    ...reminder,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastNotifiedAt: reminder.lastNotifiedAt ?? null,
  });
  return ref.id;
}

export async function updateReminderDoc(uid, petId, reminderId, patch) {
  await updateDoc(reminderDoc(uid, petId, reminderId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteReminderDoc(uid, petId, reminderId) {
  await deleteDoc(reminderDoc(uid, petId, reminderId));
}

export async function getReminder(uid, petId, reminderId) {
  const snap = await getDoc(reminderDoc(uid, petId, reminderId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export function subscribeUpcomingReminders(uid, callback, onError) {
  const reminderUnsubs = new Map();
  const reminderRowsByPet = new Map();

  const emit = () => {
    const nowMs = Date.now();
    const merged = Array.from(reminderRowsByPet.values())
      .flat()
      .filter((item) => {
        const due = item?.dueDate?.toDate ? item.dueDate.toDate() : item?.dueDate;
        const dueMs = due instanceof Date ? due.getTime() : new Date(due).getTime();
        return item.active && Number.isFinite(dueMs) && dueMs >= nowMs;
      })
      .sort((a, b) => {
        const aMs =
          a?.dueDate?.toDate instanceof Function
            ? a.dueDate.toDate().getTime()
            : new Date(a.dueDate).getTime();
        const bMs =
          b?.dueDate?.toDate instanceof Function
            ? b.dueDate.toDate().getTime()
            : new Date(b.dueDate).getTime();
        return aMs - bMs;
      });

    callback(merged);
  };

  const petsUnsub = onSnapshot(
    petsCol(uid),
    (petsSnap) => {
      const currentPetIds = new Set(petsSnap.docs.map((d) => d.id));

      for (const [petId, unsub] of reminderUnsubs.entries()) {
        if (!currentPetIds.has(petId)) {
          unsub();
          reminderUnsubs.delete(petId);
          reminderRowsByPet.delete(petId);
        }
      }

      petsSnap.docs.forEach((petSnap) => {
        const petId = petSnap.id;
        const pet = petSnap.data();

        if (reminderUnsubs.has(petId)) return;

        const q = query(remindersCol(uid, petId), orderBy('dueDate', 'asc'));
        const unsub = onSnapshot(
          q,
          (reminderSnap) => {
            reminderRowsByPet.set(
              petId,
              reminderSnap.docs.map((d) => ({
                id: d.id,
                ...d.data(),
                petId,
                petName: d.data().petName || pet.name || '',
              }))
            );
            emit();
          },
          onError
        );

        reminderUnsubs.set(petId, unsub);
      });

      emit();
    },
    onError
  );

  return () => {
    petsUnsub?.();
    for (const unsub of reminderUnsubs.values()) unsub?.();
    reminderUnsubs.clear();
    reminderRowsByPet.clear();
  };
}
