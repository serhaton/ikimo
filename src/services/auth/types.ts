/** Giriş arka ucu: Supabase (gerçek) ya da geliştirme (sahte kullanıcı). */
export type AuthProvider = 'apple' | 'google';

export interface AuthUser {
  id: string;
  email: string | null;
  /** Sağlayıcıdan gelen ad (Apple yalnızca ilk girişte verir); yoksa ''. */
  name: string;
  provider: AuthProvider | 'dev';
}

export interface AuthBackend {
  /** Bu cihazda bu sağlayıcıyla giriş yapılabilir mi? */
  available(provider: AuthProvider): boolean;
  /** Saklı oturumu geri yükler. */
  restore(): Promise<AuthUser | null>;
  /** Yerel giriş penceresini açar. Kullanıcı vazgeçerse `null`; hata olursa fırlatır. */
  signIn(provider: AuthProvider): Promise<AuthUser | null>;
  signOut(): Promise<void>;
  /** Hesabı ve bütün verisini sunucuda siler. */
  deleteAccount(): Promise<void>;
}
