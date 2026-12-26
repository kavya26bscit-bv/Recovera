/**
 * Recovera — Firebase Auth & Cloud Firestore Service
 * Securely stores user profiles, assessment results, checklist state,
 * and saved personal recovery checklists under users/{uid}.
 *
 * Uses lazy CDN imports so the app stays zero-build and never fails
 * when Firebase keys have not yet been configured.
 */

import { FIREBASE_CONFIG, isFirebaseConfigured } from './firebase-config.js';

const FIREBASE_VERSION = '10.14.1';
const CDN_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;

let sdkPromise = null;

async function getFirebase() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Update js/firebase-config.js with your project keys.');
  }
  if (sdkPromise) return sdkPromise;

  sdkPromise = (async () => {
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${CDN_BASE}/firebase-app.js`),
      import(`${CDN_BASE}/firebase-auth.js`),
      import(`${CDN_BASE}/firebase-firestore.js`),
    ]);

    const app = appMod.getApps().length
      ? appMod.getApp()
      : appMod.initializeApp(FIREBASE_CONFIG);

    const auth = authMod.getAuth(app);
    const db = fsMod.getFirestore(app);
    return { auth, db, authMod, fsMod };
  })();

  return sdkPromise;
}

function mapUserDoc(uid, data = {}, fallbackEmail = '') {
  return {
    id: uid,
    uid,
    fullName: data.fullName || 'Recovera User',
    email: data.email || fallbackEmail,
    bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks : [],
    checklist: Array.isArray(data.checklist) ? data.checklist : [],
    checklistAnswers: data.checklistAnswers && typeof data.checklistAnswers === 'object' ? data.checklistAnswers : {},
    assessment: data.assessment && typeof data.assessment === 'object' ? data.assessment : {},
    completedFollowUps: Array.isArray(data.completedFollowUps) ? data.completedFollowUps : [],
    createdAt: data.createdAt || new Date().toISOString(),
  };
}

export async function firebaseRegister({ fullName, email, password, confirmPassword }) {
  const cleanName = String(fullName || '').trim();
  if (cleanName.length < 2) {
    return { ok: false, field: 'name', error: 'Please enter your full name (at least 2 characters).' };
  }
  if (password !== confirmPassword) {
    return { ok: false, field: 'confirm', error: 'Passwords do not match.' };
  }

  const { auth, db, authMod, fsMod } = await getFirebase();
  try {
    const cred = await authMod.createUserWithEmailAndPassword(auth, email, password);
    await authMod.updateProfile(cred.user, { displayName: cleanName });

    const profileData = {
      fullName: cleanName,
      email: cred.user.email,
      bookmarks: [],
      checklist: [],
      checklistAnswers: {},
      assessment: {},
      completedFollowUps: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await fsMod.setDoc(fsMod.doc(db, 'users', cred.user.uid), profileData);
    return { ok: true, user: mapUserDoc(cred.user.uid, profileData, cred.user.email) };
  } catch (err) {
    return { ok: false, field: 'email', error: err.message || 'Registration failed.' };
  }
}

export async function firebaseLogin({ email, password }) {
  const { auth, db, authMod, fsMod } = await getFirebase();
  try {
    const cred = await authMod.signInWithEmailAndPassword(auth, email, password);
    const snap = await fsMod.getDoc(fsMod.doc(db, 'users', cred.user.uid));
    const data = snap.exists() ? snap.data() : { fullName: cred.user.displayName, email: cred.user.email };
    return { ok: true, user: mapUserDoc(cred.user.uid, data, cred.user.email) };
  } catch (err) {
    return { ok: false, error: err.message || 'Invalid email or password.' };
  }
}

export async function firebaseLogout() {
  if (!isFirebaseConfigured()) return;
  const { auth, authMod } = await getFirebase();
  await authMod.signOut(auth);
}

export async function firebaseGetCurrentUser() {
  if (!isFirebaseConfigured()) return null;
  const { auth, db, authMod, fsMod } = await getFirebase();

  const fbUser = await new Promise((resolve) => {
    const unsub = authMod.onAuthStateChanged(auth, (u) => {
      unsub();
      resolve(u || null);
    });
  });

  if (!fbUser) return null;
  const snap = await fsMod.getDoc(fsMod.doc(db, 'users', fbUser.uid));
  const data = snap.exists() ? snap.data() : { fullName: fbUser.displayName, email: fbUser.email };
  return mapUserDoc(fbUser.uid, data, fbUser.email);
}

export async function firebaseSyncUserState(uid, patch = {}) {
  if (!isFirebaseConfigured() || !uid) return null;
  const { db, fsMod } = await getFirebase();
  const payload = {
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await fsMod.setDoc(fsMod.doc(db, 'users', uid), payload, { merge: true });
  return true;
}

export async function firebaseListChecklists(uid) {
  const { db, fsMod } = await getFirebase();
  const colRef = fsMod.collection(db, 'users', uid, 'savedChecklists');
  const q = fsMod.query(colRef, fsMod.orderBy('savedAt', 'desc'));
  const snap = await fsMod.getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function firebaseSaveChecklist(uid, payload) {
  const { db, fsMod } = await getFirebase();
  const colRef = fsMod.collection(db, 'users', uid, 'savedChecklists');
  const record = {
    email: String(payload.email || '').toLowerCase(),
    title: String(payload.title || '').trim() || `Recovery Checklist — ${new Date().toLocaleDateString()}`,
    notes: String(payload.notes || '').trim(),
    readinessScore: Number(payload.readinessScore) || 0,
    scoreTier: String(payload.scoreTier || 'Needs Review'),
    completedCount: Number(payload.completedCount) || 0,
    totalCount: Number(payload.totalCount) || 0,
    checklistAnswers: { ...(payload.checklistAnswers || {}) },
    assessment: { ...(payload.assessment || {}) },
    completedFollowUps: [...(payload.completedFollowUps || [])],
    savedAt: new Date().toISOString(),
  };
  const docRef = await fsMod.addDoc(colRef, record);
  return { id: docRef.id, ...record };
}

export async function firebaseUpdateChecklist(uid, id, payload) {
  const { db, fsMod } = await getFirebase();
  const docRef = fsMod.doc(db, 'users', uid, 'savedChecklists', id);
  const updates = {
    ...(payload.title !== undefined ? { title: String(payload.title).trim() } : {}),
    ...(payload.notes !== undefined ? { notes: String(payload.notes).trim() } : {}),
    ...(payload.readinessScore !== undefined ? { readinessScore: Number(payload.readinessScore) } : {}),
    ...(payload.scoreTier !== undefined ? { scoreTier: String(payload.scoreTier) } : {}),
    ...(payload.completedCount !== undefined ? { completedCount: Number(payload.completedCount) } : {}),
    ...(payload.totalCount !== undefined ? { totalCount: Number(payload.totalCount) } : {}),
    ...(payload.checklistAnswers ? { checklistAnswers: { ...payload.checklistAnswers } } : {}),
    ...(payload.assessment ? { assessment: { ...payload.assessment } } : {}),
    ...(Array.isArray(payload.completedFollowUps) ? { completedFollowUps: [...payload.completedFollowUps] } : {}),
    updatedAt: new Date().toISOString(),
  };
  await fsMod.setDoc(docRef, updates, { merge: true });
  const snap = await fsMod.getDoc(docRef);
  return { id: snap.id, ...snap.data() };
}

export async function firebaseDeleteChecklist(uid, id) {
  const { db, fsMod } = await getFirebase();
  await fsMod.deleteDoc(fsMod.doc(db, 'users', uid, 'savedChecklists', id));
  return true;
}
