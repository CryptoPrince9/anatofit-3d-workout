import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously, deleteUser, User } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  deleteDoc,
  getDocs,
} from 'firebase/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';
import { FourWeekProgram, UserProfile, WorkoutSessionLog } from '../types/fitness';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.apiKey !== 'your_firebase_web_api_key' &&
      firebaseConfig.projectId
  );
}

function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  return getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
}

/**
 * Signs in anonymously so users of all ages (including seniors & kids without email)
 * can start training immediately with zero sign-up friction.
 */
export async function ensureAuthenticatedUser(): Promise<User | null> {
  const app = getFirebaseApp();
  if (!app) return null;
  const auth = getAuth(app);
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const app = getFirebaseApp();
  if (!app) return null;
  const db = getFirestore(app);
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const app = getFirebaseApp();
  if (!app) return;
  const db = getFirestore(app);
  await setDoc(doc(db, 'users', profile.uid), profile, { merge: true });
}

export async function saveFourWeekProgram(
  uid: string,
  program: FourWeekProgram
): Promise<void> {
  const app = getFirebaseApp();
  if (!app) return;
  const db = getFirestore(app);
  await setDoc(doc(db, 'users', uid, 'programs', program.id), program);
}

export async function logWorkoutHistory(
  uid: string,
  session: Omit<WorkoutSessionLog, 'id'>
): Promise<void> {
  const app = getFirebaseApp();
  if (!app) return;
  const db = getFirestore(app);
  await addDoc(collection(db, 'users', uid, 'workoutHistory'), session);
}

export async function getAnimationDownloadUrl(storagePath: string): Promise<string | null> {
  const app = getFirebaseApp();
  if (!app) return null;
  const storage = getStorage(app);
  return getDownloadURL(ref(storage, storagePath));
}

/**
 * Permanently deletes all user profile data, programs, workout history, and Firebase Auth record.
 * Mandatory for Google Play Store Account & Data Deletion compliance.
 */
export async function deleteAllUserDataAndAccount(): Promise<void> {
  const app = getFirebaseApp();
  if (!app) return;
  const auth = getAuth(app);
  const user = auth.currentUser;
  if (!user) return;

  const db = getFirestore(app);
  const uid = user.uid;

  const programsSnap = await getDocs(collection(db, 'users', uid, 'programs'));
  for (const d of programsSnap.docs) {
    await deleteDoc(d.ref);
  }

  const historySnap = await getDocs(collection(db, 'users', uid, 'workoutHistory'));
  for (const d of historySnap.docs) {
    await deleteDoc(d.ref);
  }

  await deleteDoc(doc(db, 'users', uid));
  await deleteUser(user);
}
