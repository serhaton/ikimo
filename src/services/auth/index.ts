/**
 * Giriş durumu. Açılışta giriş ekranı yoktur; giriş yalnızca ortak kart oluştururken, bir karta
 * katılırken ya da "Kartlarını yedekle" seçilince istenir. Giriş sonrası işler (profil, taşıma,
 * bildirim jetonu) services/session.ts içindedir.
 */
import { create } from 'zustand';

import { BACKEND_CONFIGURED, DEV_BACKEND } from '@/config';

import { DevAuth } from './DevAuth';
import { SupabaseAuth } from './SupabaseAuth';
import type { AuthBackend, AuthProvider, AuthUser } from './types';

export type { AuthProvider, AuthUser } from './types';

interface AuthState {
  user: AuthUser | null;
  /** Saklı oturum okundu. */
  ready: boolean;
}

export const useAuth = create<AuthState>(() => ({ user: null, ready: false }));

/** Giriş bu derlemede yapılabilir mi? (Anahtarsız derlemede hayır; ekran bunu açıkça söyler.) */
export const authConfigured = DEV_BACKEND || BACKEND_CONFIGURED;

let backend: AuthBackend | null = null;
function auth(): AuthBackend | null {
  if (!authConfigured) return null;
  backend ??= DEV_BACKEND ? new DevAuth() : new SupabaseAuth();
  return backend;
}

export const isDevAuth = DEV_BACKEND;

export function providerAvailable(provider: AuthProvider): boolean {
  return auth()?.available(provider) ?? false;
}

export async function restoreAuth(): Promise<AuthUser | null> {
  let user: AuthUser | null = null;
  try {
    user = (await auth()?.restore()) ?? null;
  } catch {
    user = null;
  }
  useAuth.setState({ user, ready: true });
  return user;
}

/** Yerel giriş penceresi. Vazgeçilirse null; hata olursa fırlatır. */
export async function authSignIn(provider: AuthProvider): Promise<AuthUser | null> {
  const user = (await auth()?.signIn(provider)) ?? null;
  if (user) useAuth.setState({ user });
  return user;
}

export async function authSignOut(): Promise<void> {
  try {
    await auth()?.signOut();
  } finally {
    useAuth.setState({ user: null });
  }
}

export async function authDeleteAccount(): Promise<void> {
  await auth()?.deleteAccount();
  useAuth.setState({ user: null });
}

export function currentUser(): AuthUser | null {
  return useAuth.getState().user;
}
