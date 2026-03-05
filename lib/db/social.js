import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

import { firestore } from '@/lib/firebase';

function postsCol() {
  return collection(firestore, 'posts');
}

function postDoc(postId) {
  return doc(firestore, 'posts', postId);
}

function postCommentsCol(postId) {
  return collection(firestore, 'posts', postId, 'comments');
}

function postCommentDoc(postId, commentId) {
  return doc(firestore, 'posts', postId, 'comments', commentId);
}

function postLikeDoc(postId, uid) {
  return doc(firestore, 'posts', postId, 'likes', uid);
}

function userSavedPostsCol(uid) {
  return collection(firestore, 'users', uid, 'savedPosts');
}

function userSavedPostDoc(uid, postId) {
  return doc(firestore, 'users', uid, 'savedPosts', postId);
}

function userBlockedUsersCol(uid) {
  return collection(firestore, 'users', uid, 'blockedUsers');
}

function userBlockedUserDoc(uid, blockedUid) {
  return doc(firestore, 'users', uid, 'blockedUsers', blockedUid);
}

function userHiddenPostsCol(uid) {
  return collection(firestore, 'users', uid, 'hiddenPosts');
}

function userHiddenPostDoc(uid, postId) {
  return doc(firestore, 'users', uid, 'hiddenPosts', postId);
}

function postReportsCol() {
  return collection(firestore, 'postReports');
}

export function subscribeSocialFeed(callback, onError, options = {}) {
  const q = query(postsCol(), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(typeof options.limit === 'number' ? rows.slice(0, options.limit) : rows);
    },
    onError
  );
}

export function subscribeSocialPost(postId, callback, onError) {
  if (!postId) {
    callback(null);
    return () => {};
  }

  return onSnapshot(
    postDoc(postId),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback({ id: snap.id, ...snap.data() });
    },
    onError
  );
}

export async function createSocialPost(uid, payload) {
  const ref = await addDoc(postsCol(), {
    ownerUid: uid,
    ownerName: payload.ownerName || 'PetCare User',
    ownerPhotoUrl: payload.ownerPhotoUrl || null,
    petId: payload.petId || null,
    petName: payload.petName || null,
    mediaType: payload.mediaType || (payload.videoUrl ? 'video' : 'image'),
    videoUrl: payload.videoUrl || null,
    videoPath: payload.videoPath || null,
    videoThumbnailUrl: payload.videoThumbnailUrl || null,
    imageUrl: payload.imageUrl || null,
    imagePath: payload.imagePath || null,
    caption: payload.caption || '',
    visibility: 'public',
    likeCount: 0,
    commentCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export function subscribePostLikeState(postId, uid, callback, onError) {
  if (!postId || !uid) {
    callback(false);
    return () => {};
  }

  return onSnapshot(
    postLikeDoc(postId, uid),
    (snap) => callback(snap.exists()),
    onError
  );
}

export async function togglePostLike(postId, uid) {
  await runTransaction(firestore, async (tx) => {
    const likeRef = postLikeDoc(postId, uid);
    const pRef = postDoc(postId);
    const [likeSnap, postSnap] = await Promise.all([tx.get(likeRef), tx.get(pRef)]);

    if (!postSnap.exists()) {
      throw new Error('Post not found.');
    }

    const currentLikeCount = Number(postSnap.data().likeCount || 0);

    if (likeSnap.exists()) {
      tx.delete(likeRef);
      tx.update(pRef, {
        likeCount: Math.max(0, currentLikeCount - 1),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    tx.set(likeRef, {
      uid,
      createdAt: serverTimestamp(),
    });
    tx.update(pRef, {
      likeCount: currentLikeCount + 1,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function setPostLikeState(postId, uid, shouldLike) {
  if (!postId || !uid) return;
  await runTransaction(firestore, async (tx) => {
    const likeRef = postLikeDoc(postId, uid);
    const pRef = postDoc(postId);
    const [likeSnap, postSnap] = await Promise.all([tx.get(likeRef), tx.get(pRef)]);

    if (!postSnap.exists()) {
      throw new Error('Post not found.');
    }

    const hasLike = likeSnap.exists();
    const wantsLike = !!shouldLike;
    if (hasLike === wantsLike) {
      return;
    }

    const currentLikeCount = Number(postSnap.data().likeCount || 0);
    if (wantsLike) {
      tx.set(likeRef, {
        uid,
        createdAt: serverTimestamp(),
      });
      tx.update(pRef, {
        likeCount: currentLikeCount + 1,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    tx.delete(likeRef);
    tx.update(pRef, {
      likeCount: Math.max(0, currentLikeCount - 1),
      updatedAt: serverTimestamp(),
    });
  });
}

export function subscribePostComments(postId, callback, onError) {
  const q = query(postCommentsCol(postId), orderBy('createdAt', 'asc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function createPostComment(postId, uid, payload) {
  const rawClientId = String(payload?.clientId || '').trim();
  if (rawClientId) {
    const clientId = rawClientId.replace(/[/.#$[\]\s]/g, '_').slice(0, 120);
    const commentRef = postCommentDoc(postId, clientId);

    await runTransaction(firestore, async (tx) => {
      const pRef = postDoc(postId);
      const [postSnap, commentSnap] = await Promise.all([tx.get(pRef), tx.get(commentRef)]);
      if (!postSnap.exists()) {
        throw new Error('Post not found.');
      }
      if (commentSnap.exists()) {
        return;
      }

      tx.set(commentRef, {
        uid,
        userName: payload.userName || 'PetCare User',
        text: payload.text,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.update(pRef, {
        commentCount: Number(postSnap.data().commentCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });
    });
    return;
  }

  await addDoc(postCommentsCol(postId), {
    uid,
    userName: payload.userName || 'PetCare User',
    text: payload.text,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await runTransaction(firestore, async (tx) => {
    const pRef = postDoc(postId);
    const snap = await tx.get(pRef);
    if (!snap.exists()) return;
    tx.update(pRef, {
      commentCount: Number(snap.data().commentCount || 0) + 1,
      updatedAt: serverTimestamp(),
    });
  });
}

export function subscribeSavedPostState(postId, uid, callback, onError) {
  if (!postId || !uid) {
    callback(false);
    return () => {};
  }

  return onSnapshot(
    userSavedPostDoc(uid, postId),
    (snap) => callback(snap.exists()),
    onError
  );
}

export function subscribeSavedPosts(uid, callback, onError) {
  if (!uid) {
    callback([]);
    return () => {};
  }

  const q = query(userSavedPostsCol(uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export async function toggleSavedPost(postId, uid, payload = {}) {
  await runTransaction(firestore, async (tx) => {
    const savedRef = userSavedPostDoc(uid, postId);
    const savedSnap = await tx.get(savedRef);

    if (savedSnap.exists()) {
      tx.delete(savedRef);
      return;
    }

    tx.set(savedRef, {
      postId,
      ownerUid: payload.ownerUid || null,
      ownerName: payload.ownerName || null,
      imageUrl: payload.imageUrl || null,
      caption: payload.caption || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}

export function subscribeBlockedUsers(uid, callback, onError) {
  if (!uid) {
    callback?.([]);
    return () => {};
  }
  const q = query(userBlockedUsersCol(uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => d.id)),
    onError
  );
}

export async function blockSocialUser(uid, blockedUid, payload = {}) {
  if (!uid || !blockedUid || uid === blockedUid) {
    throw new Error('Gecerli bir kullanici secin.');
  }
  await setDoc(
    userBlockedUserDoc(uid, blockedUid),
    {
      uid: blockedUid,
      ownerName: payload.ownerName || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function unblockSocialUser(uid, blockedUid) {
  if (!uid || !blockedUid) return;
  await deleteDoc(userBlockedUserDoc(uid, blockedUid));
}

export function subscribeHiddenPosts(uid, callback, onError) {
  if (!uid) {
    callback?.([]);
    return () => {};
  }
  const q = query(userHiddenPostsCol(uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => d.id)),
    onError
  );
}

export async function hideSocialPost(uid, postId, payload = {}) {
  if (!uid || !postId) return;
  await setDoc(
    userHiddenPostDoc(uid, postId),
    {
      postId,
      ownerUid: payload.ownerUid || null,
      caption: payload.caption || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function unhideSocialPost(uid, postId) {
  if (!uid || !postId) return;
  await deleteDoc(userHiddenPostDoc(uid, postId));
}

export async function reportSocialPost(uid, postId, payload = {}) {
  if (!uid || !postId) {
    throw new Error('Gonderi raporlanamadi.');
  }
  const reason = String(payload.reason || 'other')
    .trim()
    .toLowerCase()
    .slice(0, 32);
  const note = String(payload.note || '').trim().slice(0, 500);

  await addDoc(postReportsCol(), {
    postId,
    reporterUid: uid,
    ownerUid: payload.ownerUid || null,
    reason: reason || 'other',
    note: note || null,
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}
