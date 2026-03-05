import { collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { firestore, functionsClient } from '@/lib/firebase';

function rewardWalletDoc(uid) {
  return doc(firestore, 'users', uid, 'rewardWallet', 'default');
}

function rewardEventsCol(uid) {
  return collection(firestore, 'users', uid, 'rewardEvents');
}

function rewardCatalogCol() {
  return collection(firestore, 'rewardCatalog');
}

export async function ensureRewardWallet(uid) {
  if (!uid) return;
  await setDoc(
    rewardWalletDoc(uid),
    {
      balancePoints: 0,
      totalEarnedPoints: 0,
      totalRedeemedPoints: 0,
      dailyEarnedDate: null,
      dailyEarnedPoints: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeRewardWallet(uid, callback, onError) {
  if (!uid) {
    callback?.(null);
    return () => {};
  }
  return onSnapshot(
    rewardWalletDoc(uid),
    (snap) => callback(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError
  );
}

export function subscribeRewardCatalog(callback, onError) {
  const q = query(rewardCatalogCol(), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(rows.filter((item) => item.active !== false));
    },
    onError
  );
}

export function subscribeRewardEvents(uid, callback, onError) {
  if (!uid) {
    callback?.([]);
    return () => {};
  }
  const q = query(rewardEventsCol(uid), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function grantRewardPoints(uid, payload = {}) {
  if (!uid) throw new Error('Kullanici bulunamadi.');
  const callClaim = httpsCallable(functionsClient, 'claimRewardedAdPoints');
  const result = await callClaim({
    reference: String(payload.reference || '').trim() || null,
    note: String(payload.note || '').trim() || null,
  });
  return result?.data || null;
}

export async function createRewardClaimSession(uid) {
  if (!uid) throw new Error('Kullanici bulunamadi.');
  const callable = httpsCallable(functionsClient, 'createRewardClaimSession');
  const result = await callable({});
  return result?.data || null;
}

export async function redeemReward(uid, rewardId) {
  if (!uid) throw new Error('Kullanici bulunamadi.');
  if (!rewardId) throw new Error('Odul secimi gerekli.');
  const callRedeem = httpsCallable(functionsClient, 'redeemRewardByPoints');
  const result = await callRedeem({ rewardId });
  return result?.data || null;
}
