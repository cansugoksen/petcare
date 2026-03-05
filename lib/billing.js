import { addDoc, collection, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import * as WebBrowser from 'expo-web-browser';

import { firestore, functionsClient } from '@/lib/firebase';

function checkoutSessionsCol(uid) {
  return collection(firestore, 'customers', uid, 'checkout_sessions');
}

async function waitForCheckoutUrl(sessionRef, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      unsub?.();
      reject(new Error('Odeme oturumu zaman asimina ugradi. Tekrar deneyin.'));
    }, timeoutMs);

    const unsub = onSnapshot(
      sessionRef,
      (snap) => {
        const data = snap.data() || {};
        if (data.error?.message) {
          clearTimeout(timeout);
          unsub?.();
          reject(new Error(data.error.message));
          return;
        }

        if (data.url) {
          clearTimeout(timeout);
          unsub?.();
          resolve(data.url);
        }
      },
      (err) => {
        clearTimeout(timeout);
        unsub?.();
        reject(err);
      }
    );
  });
}

export async function startStripeCheckoutFlow({
  uid,
  priceId,
  successUrl = 'petcare://premium/success',
  cancelUrl = 'petcare://premium/cancel',
}) {
  if (!uid) throw new Error('Kullanici bulunamadi.');
  if (!priceId) throw new Error('Price ID tanimli degil.');

  const sessionRef = await addDoc(checkoutSessionsCol(uid), {
    price: priceId,
    success_url: successUrl,
    cancel_url: cancelUrl,
    client_reference_id: uid,
    metadata: {
      uid,
    },
    createdAt: serverTimestamp(),
  });

  const checkoutUrl = await waitForCheckoutUrl(sessionRef);
  await WebBrowser.openBrowserAsync(checkoutUrl);
}

export async function syncSubscriptionPlan(uid) {
  if (!uid) throw new Error('Kullanici bulunamadi.');
  const callable = httpsCallable(functionsClient, 'syncUserSubscriptionPlan');
  const result = await callable({});
  return !!result?.data?.active;
}
