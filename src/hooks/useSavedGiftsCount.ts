import { useEffect, useState } from 'react';
import {
  GIFTS_UPDATED_EVENT,
  listSavedGiftsFromStorage,
} from '../utils/giftProject';
import { listAllGiftsUnified } from '../lib/giftStorage';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../lib/auth';

/**
 * Tracks the live count of saved gifts across localStorage and (when configured)
 * Supabase `public.gifts`, refreshing automatically whenever gifts are saved,
 * shared, deleted, or the signed-in account changes.
 */
export function useSavedGiftsCount(): number {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [count, setCount] = useState<number>(
    () => listSavedGiftsFromStorage().length
  );

  useEffect(() => {
    let active = true;

    const syncCount = () => {
      const localCount = listSavedGiftsFromStorage().length;
      if (active) {
        setCount(localCount);
      }
      if (isSupabaseConfigured()) {
        void listAllGiftsUnified({ userId }).then((res) => {
          if (active) {
            setCount(res.items.length);
          }
        });
      }
    };

    syncCount();

    const handleEvent = () => syncCount();
    window.addEventListener(GIFTS_UPDATED_EVENT, handleEvent);
    window.addEventListener('storage', handleEvent);

    return () => {
      active = false;
      window.removeEventListener(GIFTS_UPDATED_EVENT, handleEvent);
      window.removeEventListener('storage', handleEvent);
    };
  }, [userId]);

  return count;
}
