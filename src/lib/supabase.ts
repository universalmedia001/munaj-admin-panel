import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  ((import.meta as any).env?.VITE_SUPABASE_URL as string) ||
  ((import.meta as any).env?.NEXT_PUBLIC_SUPABASE_URL as string) ||
  'https://yqdlmmuxbseyzdbaymsy.supabase.co';

export const SUPABASE_ANON_KEY =
  ((import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string) ||
  ((import.meta as any).env?.NEXT_PUBLIC_SUPABASE_ANON_KEY as string) ||
  'sb_publishable_ByZFOml20RCB5vuE1kRrPQ_RJ3BXJ98';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

/**
 * Upload an image file to Supabase Storage.
 * Falls back across buckets: 'munaj-media', 'food-images', 'media', 'public'
 */
export async function uploadToStorage(
  file: File,
  preferredBucket: string = 'munaj-media',
  pathPrefix: string = 'uploads'
): Promise<{ url: string; error?: string }> {
  try {
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${pathPrefix}/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

    // Try uploading to preferred bucket
    const bucketsToTry = [preferredBucket, 'munaj-media', 'food-images', 'media', 'public'];
    const uniqueBuckets = Array.from(new Set(bucketsToTry));

    for (const bucket of uniqueBuckets) {
      try {
        const { data, error } = await supabase.storage.from(bucket).upload(fileName, file, {
          cacheControl: '3600',
          upsert: true,
        });

        if (!error && data) {
          const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(fileName);
          if (publicUrlData?.publicUrl) {
            return { url: publicUrlData.publicUrl };
          }
        }
      } catch {
        // Try next bucket
      }
    }

    // If bucket creation or permissions not yet configured in Supabase console,
    // convert to base64 Data URL so the admin can still save preview media without blocking
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({ url: reader.result as string });
      };
      reader.onerror = () => {
        resolve({ url: '', error: 'Failed to read image file' });
      };
      reader.readAsDataURL(file);
    });
  } catch (err: any) {
    return { url: '', error: err?.message || 'Upload failed' };
  }
}

/**
 * Play a notification chime for new orders / incoming support messages
 */
export function playNotificationSound(type: 'order' | 'support' | 'success' = 'order') {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'order') {
      // Pleasant double chime for new orders
      const now = ctx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880, now + 0.15); // A5
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'support') {
      const now = ctx.currentTime;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(659.25, now); // E5
      osc.frequency.setValueAtTime(523.25, now + 0.12); // C5
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else {
      const now = ctx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.1);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch {
    // AudioContext blocked or not supported
  }
}
