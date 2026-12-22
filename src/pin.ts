import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

// Same PIN as the old in-app admin panel: Firestore config/admin, field "pin".
// After 4 wrong attempts the panel locks for 15 minutes on this phone.
const MAX_ATTEMPTS = 4;
const LOCK_MS = 15 * 60 * 1000;
const K_ATTEMPTS = 'thandraPinAttempts';
const K_LOCKED = 'thandraPinLockedUntil';

export async function tryUnlock(entered: string): Promise<{ ok: boolean; error?: string }> {
  const lockedUntil = Number((await AsyncStorage.getItem(K_LOCKED)) || 0);
  if (Date.now() < lockedUntil) {
    return { ok: false, error: 'Too many wrong attempts. Try again after ' + new Date(lockedUntil).toLocaleTimeString('en-IN') + '.' };
  }
  let actual: string;
  try {
    const snap = await getDoc(doc(db, 'config', 'admin'));
    actual = snap.exists() ? String(snap.data().pin ?? '') : '';
  } catch (e: any) {
    return { ok: false, error: 'Could not check the PIN: ' + (e?.code || e?.message || e) };
  }
  if (!actual) return { ok: false, error: 'No PIN is set. Add a "pin" field to Firestore config/admin.' };

  if (entered.trim() === actual) {
    await AsyncStorage.multiRemove([K_ATTEMPTS, K_LOCKED]);
    return { ok: true };
  }
  const n = Number((await AsyncStorage.getItem(K_ATTEMPTS)) || 0) + 1;
  if (n >= MAX_ATTEMPTS) {
    await AsyncStorage.setItem(K_LOCKED, String(Date.now() + LOCK_MS));
    await AsyncStorage.removeItem(K_ATTEMPTS);
    return { ok: false, error: 'Wrong PIN. Locked for 15 minutes.' };
  }
  await AsyncStorage.setItem(K_ATTEMPTS, String(n));
  return { ok: false, error: `Wrong PIN. ${MAX_ATTEMPTS - n} attempt(s) left.` };
}
