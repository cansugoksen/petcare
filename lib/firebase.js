import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage } from 'firebase/storage';

const firebaSeconfig = {
  apiKey: 'AIzaSyBHab2tlCJ2DqWbbN1iWprcqyb7GGnhkTA',
  authDomain: 'petcare-7361d.firebaseapp.com',
  projectId: 'petcare-7361d',
  storageBucket: 'petcare-7361d.firebasestorage.app',
  messagingSenderId: '1037349357728',
  appId: '1:1037349357728:web:ea902e1c990e8a9bf1a1c5',
  measurementId: 'G-7G9F2NTQGC',
};

function getStorageBucketCandidates(bucketName) {
  const set = new Set();
  const ordered = [];

  const push = (value) => {
    if (!value || set.has(value)) return;
    set.add(value);
    ordered.push(value);
  };

  if (bucketName) {
    // Prefer appspot bucket first because many Firebase Storage projects still resolve there reliably.
    if (bucketName.endsWith('.firebasestorage.app')) {
      push(bucketName.replace('.firebasestorage.app', '.appspot.com'));
      push(bucketName);
    } else if (bucketName.endsWith('.appspot.com')) {
      push(bucketName);
      push(bucketName.replace('.appspot.com', '.firebasestorage.app'));
    } else {
      push(bucketName);
    }
  }

  return ordered;
}

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaSeconfig);

export const auth = (() => {
  try {
    return initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    return getAuth(firebaseApp);
  }
})();

export const firestore = getFirestore(firebaseApp);
export const functionsClient = getFunctions(firebaseApp, 'europe-west1');
export const storage = getStorage(firebaseApp);
export const storageBucketCandidates = getStorageBucketCandidates(firebaSeconfig.storageBucket);


