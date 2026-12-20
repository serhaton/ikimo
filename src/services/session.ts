/**
 * Oturum akışları: giriş sonrası yapılanlar, çıkış ve hesap silme. Ekranlar yalnızca bunları çağırır.
 */
import { clearAccountCards, migrateToAccount, refreshCards, startCards } from '@/store/cards';
import { useSettings } from '@/store/settings';

import { reflectEntitlements, refreshSeasons, saveProfile } from './account';
import { authDeleteAccount, authSignIn, authSignOut, currentUser, restoreAuth, type AuthProvider, type AuthUser } from './auth';
import { notifications } from './notifications';
import { getEntitlements, onOwnedChange } from './store';

/** Giriş yapılmışken: profil, hak durumu ve bildirim jetonu hesaba yazılır. Hatalar akışı kesmez. */
async function syncAccount(user: AuthUser): Promise<void> {
  await Promise.allSettled([saveProfile(user.id), reflectEntitlements(user.id, getEntitlements()), notifications.registerToken()]);
}

/** Uygulama açılışında bir kez. */
export async function startSession(): Promise<void> {
  startCards(false);
  void refreshSeasons();
  const user = await restoreAuth();
  startCards();
  onOwnedChange(() => {
    const current = currentUser();
    if (current) void reflectEntitlements(current.id, getEntitlements());
  });
  if (!user) return;
  await refreshCards();
  void syncAccount(user);
}

/**
 * Giriş yapar. Vazgeçilirse null döner. Başarılıysa: ad sağlayıcıdan alınır (boşsa), profil
 * yazılır, cihazdaki tek kişilik kartlar hesaba taşınır.
 */
export async function signIn(provider: AuthProvider): Promise<{ user: AuthUser; migrated: number } | null> {
  const user = await authSignIn(provider);
  if (!user) return null;
  const settings = useSettings.getState();
  if (!settings.name && user.name) settings.set({ name: user.name.split(' ')[0]!.slice(0, 40) });
  await saveProfile(user.id).catch(() => undefined);
  const migrated = await migrateToAccount().catch(() => 0);
  useSettings.getState().set({ lastMigrated: migrated });
  void syncAccount(user);
  return { user, migrated };
}

/** Ad ve renk değişti: profile ve (girişliyse) sunucuya yazılır. */
export async function saveIdentity(name: string, color: string): Promise<void> {
  useSettings.getState().set({ name: name.trim().slice(0, 40), color });
  const user = currentUser();
  if (user) await saveProfile(user.id).catch(() => undefined);
}

/** Bildirim ayarları değişti. */
export function saveNotifyPrefs(patch: { notifyPartner?: boolean; notifyTurn?: boolean; quietHours?: boolean }): void {
  useSettings.getState().set(patch);
  const user = currentUser();
  if (user) void saveProfile(user.id).catch(() => undefined);
}

/** Çıkış: hesaptaki kartlar cihazdan kalkar, sunucuda durur. */
export async function signOut(): Promise<void> {
  const user = currentUser();
  if (user) await notifications.unregisterToken(user.id);
  await authSignOut();
  clearAccountCards();
}

/** Hesabı ve bütün verisini siler (sunucu fonksiyonu). Hata olursa fırlatır; hiçbir şey silinmemiştir. */
export async function deleteAccount(): Promise<void> {
  await authDeleteAccount();
  clearAccountCards();
}
