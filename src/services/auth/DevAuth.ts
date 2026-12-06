/**
 * Geliştirme girişi (EXPO_PUBLIC_DEV_BACKEND=1): yerel pencere açılmaz, sahte bir kullanıcıyla
 * giriş yapılmış sayılır. Giriş ekranı yine görünür ki akış gerçekteki gibi gezilebilsin.
 */
import { kv } from '@/services/storage';

import type { AuthBackend, AuthUser } from './types';

const KEY = 'dev.signedIn';
const USER: AuthUser = { id: 'dev-user', email: 'dev@ikimo.invalid', name: '', provider: 'dev' };

export class DevAuth implements AuthBackend {
  available(): boolean {
    return true;
  }

  restore(): Promise<AuthUser | null> {
    return Promise.resolve(kv.getBoolean(KEY) ? USER : null);
  }

  async signIn(): Promise<AuthUser | null> {
    await new Promise((resolve) => setTimeout(resolve, 400));
    kv.set(KEY, true);
    return USER;
  }

  signOut(): Promise<void> {
    kv.remove(KEY);
    return Promise.resolve();
  }

  deleteAccount(): Promise<void> {
    kv.remove(KEY);
    kv.remove('cards.devaccount');
    return Promise.resolve();
  }
}
