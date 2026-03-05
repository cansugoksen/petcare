import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';

import { firestore } from '@/lib/firebase';

function petsCol(uid) {
  return collection(firestore, 'users', uid, 'pets');
}

function sharedPetDoc(petId) {
  return doc(firestore, 'pets', petId);
}

function sharedPetMembersCol(petId) {
  return collection(firestore, 'pets', petId, 'members');
}

function sharedPetMemberDoc(petId, uid) {
  return doc(firestore, 'pets', petId, 'members', uid);
}

function userPetMembershipsCol(uid) {
  return collection(firestore, 'users', uid, 'petMemberships');
}

function userPetMembershipDoc(uid, petId) {
  return doc(firestore, 'users', uid, 'petMemberships', petId);
}

function petInvitesCol() {
  return collection(firestore, 'petInvites');
}

export function subscribeSharedPetMemberships(uid, callback, onError) {
  const q = query(userPetMembershipsCol(uid), orderBy('joinedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export function subscribeSharedPet(petId, callback, onError) {
  return onSnapshot(
    sharedPetDoc(petId),
    (snap) => callback(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError
  );
}

export function subscribeSharedPetMembers(petId, callback, onError) {
  const q = query(sharedPetMembersCol(petId), orderBy('joinedAt', 'asc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function getFirstAccessiblePetId(uid) {
  if (!uid) return null;

  try {
    const sharedSnap = await getDocs(query(userPetMembershipsCol(uid), orderBy('joinedAt', 'desc')));
    const firstShared = sharedSnap.docs[0];
    if (firstShared) {
      const data = firstShared.data() || {};
      return data.petId || firstShared.id;
    }
  } catch {
    // Shared model her kullanicida hazir olmayabilir; legacy fallback kullan.
  }

  const legacySnap = await getDocs(query(petsCol(uid), orderBy('createdAt', 'desc')));
  const firstLegacy = legacySnap.docs[0];
  return firstLegacy ? firstLegacy.id : null;
}

function generateInviteCode(length = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function createPetInviteCode({ petId, createdByUid, role = 'family', expiresAt = null }) {
  const code = generateInviteCode();
  const ref = await addDoc(petInvitesCol(), {
    petId,
    createdByUid,
    role,
    code,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    expiresAt: expiresAt || null,
  });
  return { id: ref.id, code };
}

export async function acceptPetInviteCode({ uid, inviteCode, displayName = null }) {
  const code = String(inviteCode || '')
    .trim()
    .toUpperCase();
  if (!code) throw new Error('Davet kodu gerekli.');

  const inviteQuery = query(petInvitesCol(), where('code', '==', code));
  const inviteSnap = await getDocs(inviteQuery);
  if (inviteSnap.empty) throw new Error('Davet kodu bulunamadi.');

  const inviteRef = inviteSnap.docs[0].ref;
  const invite = inviteSnap.docs[0].data();
  if (invite.status !== 'pending') throw new Error('Davet kodu kullanilamaz durumda.');

  const petRef = sharedPetDoc(invite.petId);
  const memberRef = sharedPetMemberDoc(invite.petId, uid);
  const membershipRef = userPetMembershipDoc(uid, invite.petId);

  await runTransaction(firestore, async (tx) => {
    const [petSnap, memberSnap] = await Promise.all([tx.get(petRef), tx.get(memberRef)]);
    if (!petSnap.exists()) throw new Error('Pet bulunamadi.');
    if (memberSnap.exists()) throw new Error('Bu pet erisimi zaten mevcut.');

    const pet = petSnap.data();
    tx.set(memberRef, {
      uid,
      role: invite.role || 'family',
      displayName: displayName || null,
      joinedAt: serverTimestamp(),
      addedByUid: invite.createdByUid || null,
      notificationsEnabled: true,
    });
    tx.set(membershipRef, {
      petId: invite.petId,
      role: invite.role || 'family',
      petName: pet.name || 'Pet',
      species: pet.species || null,
      joinedAt: serverTimestamp(),
    });
    tx.set(
      inviteRef,
      {
        status: 'accepted',
        acceptedByUid: uid,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  });

  return true;
}
