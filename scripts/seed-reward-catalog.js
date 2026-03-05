const path = require('path');
const admin = require('firebase-admin');

const serviceAccountPath = path.resolve(
  __dirname,
  '..',
  'petcare-7361d-firebase-adminsdk-fbsvc-da47efedab.json'
);

const serviceAccount = require(serviceAccountPath);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

const REWARDS = [
  {
    id: 'discount-10',
    title: '%10 Indirim Kuponu',
    description: 'Partner magazada tek kullanimlik indirim kuponu.',
    pointsCost: 120,
    stockCount: 250,
    active: true,
    sortOrder: 10,
  },
  {
    id: 'toy-pack',
    title: 'Oyuncak Paketi',
    description: 'Kedi veya kopek icin mini oyuncak paketi.',
    pointsCost: 240,
    stockCount: 120,
    active: true,
    sortOrder: 20,
  },
  {
    id: 'scratch-board',
    title: 'Tirmalama Tahtasi',
    description: 'Secili urunlerden tirmalama tahtasi hediyesi.',
    pointsCost: 380,
    stockCount: 60,
    active: true,
    sortOrder: 30,
  },
];

async function seed() {
  for (const item of REWARDS) {
    await db
      .collection('rewardCatalog')
      .doc(item.id)
      .set(
        {
          ...item,
          claimedCount: item.claimedCount || 0,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          source: 'seed-reward-catalog',
        },
        { merge: true }
      );
  }
  console.log(`rewardCatalog seed tamamlandi. Kayit sayisi: ${REWARDS.length}`);
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Seed hatasi:', error);
    process.exit(1);
  });
