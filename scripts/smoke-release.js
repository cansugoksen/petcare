#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();

function read(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Missing file: ${relPath}`);
  }
  return fs.readFileSync(abs, 'utf8');
}

function assertContains(content, needle, label, failures) {
  if (!content.includes(needle)) {
    failures.push(`Missing "${needle}" in ${label}`);
  }
}

function assertNotContains(content, needle, label, failures) {
  if (content.includes(needle)) {
    failures.push(`Unexpected "${needle}" found in ${label}`);
  }
}

function checkFile(relPath, checks, failures) {
  const content = read(relPath);
  checks.forEach((check) => {
    if (check.type === 'include') {
      assertContains(content, check.needle, relPath, failures);
      return;
    }
    if (check.type === 'exclude') {
      assertNotContains(content, check.needle, relPath, failures);
    }
  });
}

function run() {
  const failures = [];

  // Auth smoke
  checkFile(
    'providers/auth-provider.jsx',
    [
      { type: 'include', needle: 'signInWithEmailAndPassword' },
      { type: 'include', needle: 'createUserWithEmailAndPassword' },
      { type: 'include', needle: 'signOut(auth)' },
      { type: 'exclude', needle: 'signInAnonymously' },
    ],
    failures
  );
  checkFile(
    'app/auth/index.jsx',
    [
      { type: 'include', needle: "mode === 'signIn'" },
      { type: 'include', needle: "mode === 'signUp'" },
      { type: 'include', needle: 'signInWithEmail(' },
      { type: 'include', needle: 'signUpWithEmail(' },
    ],
    failures
  );

  // Pet CRUD smoke
  checkFile(
    'lib/petcare-db.js',
    [
      { type: 'include', needle: 'export async function createPet' },
      { type: 'include', needle: 'export async function updatePet' },
      { type: 'include', needle: 'export async function deletePet' },
    ],
    failures
  );
  checkFile(
    'features/pets/pet-form-screen.jsx',
    [
      { type: 'include', needle: 'createPet(user.uid, payload)' },
      { type: 'include', needle: 'updatePet(user.uid, petId, payload)' },
    ],
    failures
  );
  checkFile(
    'app/(tabs)/pets.jsx',
    [
      { type: 'include', needle: 'subscribePets(' },
      { type: 'include', needle: 'deletePet(user.uid, pet.id)' },
    ],
    failures
  );

  // Social post + like + comment smoke
  checkFile(
    'app/social/new.jsx',
    [
      { type: 'include', needle: 'createSocialPost(' },
      { type: 'include', needle: 'uploadSocialPostMedia(' },
    ],
    failures
  );
  checkFile(
    'app/social/[postId].jsx',
    [
      { type: 'include', needle: 'setPostLikeState(' },
      { type: 'include', needle: 'createPostComment(' },
      { type: 'include', needle: 'toggleSavedPost(' },
    ],
    failures
  );
  checkFile(
    'lib/db/social.js',
    [
      { type: 'include', needle: 'export async function createSocialPost' },
      { type: 'include', needle: 'export async function setPostLikeState' },
      { type: 'include', needle: 'export async function createPostComment' },
    ],
    failures
  );

  // Document upload smoke
  checkFile(
    'app/pets/[petId]/documents/new.jsx',
    [
      { type: 'include', needle: 'uploadDocumentFile(' },
      { type: 'include', needle: 'createDocument(' },
    ],
    failures
  );
  checkFile(
    'app/pets/[petId]/documents/[documentId]/edit.jsx',
    [
      { type: 'include', needle: 'uploadDocumentFile(' },
      { type: 'include', needle: 'updateDocument(' },
    ],
    failures
  );
  checkFile(
    'lib/media.js',
    [
      { type: 'include', needle: 'export async function uploadPetPhoto' },
      { type: 'include', needle: 'export async function uploadSocialPostMedia' },
      { type: 'include', needle: 'export async function uploadDocumentFile' },
    ],
    failures
  );

  // Security rules smoke for social/documents/error tracking
  checkFile(
    'firestore.rules',
    [
      { type: 'include', needle: 'match /posts/{postId}' },
      { type: 'include', needle: 'match /postReports/{reportId}' },
      { type: 'include', needle: 'match /users/{uid}' },
      { type: 'include', needle: 'match /clientErrors/{errorId}' },
      { type: 'include', needle: 'match /documents/{documentId}' },
    ],
    failures
  );
  checkFile(
    'storage.rules',
    [
      { type: 'include', needle: 'match /users/{uid}/pets/{petId}/documents/{fileName}' },
      { type: 'include', needle: 'match /social/posts/{uid}/{fileName}' },
      { type: 'include', needle: 'validVideoUpload(120 * 1024 * 1024)' },
    ],
    failures
  );

  // Legal/store compliance smoke
  checkFile(
    'app/legal/index.jsx',
    [
      { type: 'include', needle: 'Yasal ve Politikalar' },
      { type: 'include', needle: 'MONETIZATION_LINKS.termsUrl' },
      { type: 'include', needle: 'MONETIZATION_LINKS.privacyUrl' },
      { type: 'include', needle: 'MONETIZATION_LINKS.rewardsRulesUrl' },
    ],
    failures
  );
  checkFile(
    'app/settings-drawer.jsx',
    [{ type: 'include', needle: "router.push('/legal')" }],
    failures
  );

  if (failures.length) {
    console.error('Release smoke checks FAILED:');
    failures.forEach((line) => console.error(`- ${line}`));
    process.exit(1);
  }

  console.log('Release smoke checks passed.');
}

run();
