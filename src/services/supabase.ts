/**
 * Supabase istemcisi. Yalnızca herkese açık (publishable) anahtarla çalışır; yetkiyi satır
 * bazlı kurallar verir. Oturum, anahtarı güvenli depoda (Keychain / Keystore) duran şifreli
 * bir MMKV dosyasında saklanır.
 *
 * İstemci ilk kullanımda kurulur: girişsiz kullanıcı için hiç ağ bağlantısı açılmaz.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { createMMKV, type MMKV } from 'react-native-mmkv';

import { BACKEND_CONFIGURED, DEV_BACKEND, SUPABASE_KEY, SUPABASE_URL } from '@/config';

import type { Database } from './data/database.types';

export type Supabase = SupabaseClient<Database>;

const KEY_NAME = 'ikimo.session.key';
let client: Supabase | null = null;
let sessionStore: MMKV | null = null;

function openSessionStore(): MMKV {
  if (sessionStore) return sessionStore;
  let key = SecureStore.getItem(KEY_NAME);
  if (!key) {
    key = Array.from(Crypto.getRandomBytes(24), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
    SecureStore.setItem(KEY_NAME, key);
  }
  sessionStore = createMMKV({ id: 'ikimo.session', encryptionKey: key });
  return sessionStore;
}

/** Gerçek arka uç kullanılabilir mi? (Geliştirme arka ucunda ve anahtarsız derlemede hayır.) */
export const remoteAvailable = BACKEND_CONFIGURED && !DEV_BACKEND;

export function supabase(): Supabase {
  if (client) return client;
  const store = openSessionStore();
  client = createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      storage: {
        getItem: (name) => store.getString(name) ?? null,
        setItem: (name, value) => store.set(name, value),
        removeItem: (name) => {
          store.remove(name);
        },
      },
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  // Oturum jetonu yalnızca uygulama öndeyken yenilenir.
  const instance = client;
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void instance.auth.startAutoRefresh();
    else void instance.auth.stopAutoRefresh();
  });
  return client;
}
