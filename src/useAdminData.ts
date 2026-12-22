import { useEffect, useState } from 'react';
import { collection, onSnapshot, type DocumentData } from 'firebase/firestore';
import { db } from './firebase';
import type { Ad, Booking, DeletionRequest } from './types';

function useCollection<T extends { id: string }>(
  name: string, enabled: boolean, onError: (e: any) => void, onData: () => void,
): T[] {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    if (!enabled) { setItems([]); return; }
    return onSnapshot(
      collection(db, name),
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as DocumentData) }) as unknown as T));
        onData();
      },
      onError,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, enabled]);
  return items;
}

const byNewest = (a?: string, b?: string) => String(b).localeCompare(String(a));

/** Live bookings, ads and deletion requests. Listens only while `enabled` (unlocked). */
export function useAdminData(enabled: boolean) {
  const [error, setError] = useState<any>(null);
  const clear = () => setError(null);
  const bookings = useCollection<Booking>('bookings', enabled, setError, clear);
  const ads = useCollection<Ad>('ads', enabled, setError, clear);
  const requests = useCollection<DeletionRequest>('deletion_requests', enabled, setError, clear);
  const sortedBookings = [...bookings].sort((a, b) => byNewest(a.createdAt, b.createdAt));
  return { bookings: sortedBookings, ads, requests, error };
}
