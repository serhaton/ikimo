/**
 * Gerçek giriş: Apple ve Google'ın yerel pencereleri; kimlik jetonu Supabase'e
 * `signInWithIdToken` ile verilir. E-posta ve şifre yoktur.
 *
 *  - Apple: expo-apple-authentication (yalnızca iOS).
 *  - Google: @react-native-google-signin/google-signin (iOS ve Android). İstemci kimlikleri
 *    config.ts'ten gelir; tanımlı değilse düğme gösterilmez.
 */
import { Platform } from 'react-native';

import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from '@/config';
import { supabase } from '@/services/supabase';

import type { AuthBackend, AuthProvider, AuthUser } from './types';

type Session = NonNullable<Awaited<ReturnType<ReturnType<typeof supabase>['auth']['getSession']>>['data']['session']>;

function toUser(session: Session, name = ''): AuthUser {
  const meta = session.user.user_metadata as { full_name?: string; name?: string } | undefined;
  const provider = (session.user.app_metadata?.provider as AuthProvider | undefined) ?? 'apple';
  return { id: session.user.id, email: session.user.email ?? null, name: name || meta?.full_name || meta?.name || '', provider };
}

let googleConfigured = false;

export class SupabaseAuth implements AuthBackend {
  available(provider: AuthProvider): boolean {
    if (provider === 'apple') return Platform.OS === 'ios';
    return GOOGLE_WEB_CLIENT_ID !== '' && (Platform.OS !== 'ios' || GOOGLE_IOS_CLIENT_ID !== '');
  }

  async restore(): Promise<AuthUser | null> {
    const { data } = await supabase().auth.getSession();
    return data.session ? toUser(data.session) : null;
  }

  async signIn(provider: AuthProvider): Promise<AuthUser | null> {
    return provider === 'apple' ? this.apple() : this.google();
  }

  private async apple(): Promise<AuthUser | null> {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Apple = require('expo-apple-authentication') as typeof import('expo-apple-authentication');
    let credential: Awaited<ReturnType<typeof Apple.signInAsync>>;
    try {
      credential = await Apple.signInAsync({
        requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL],
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
      throw error;
    }
    if (!credential.identityToken) throw new Error('apple_no_token');
    const { data, error } = await supabase().auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken });
    if (error || !data.session) throw error ?? new Error('no_session');
    // Apple adı yalnızca ilk girişte verir; jetonda yer almaz.
    const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ');
    return toUser(data.session, name);
  }

  private async google(): Promise<AuthUser | null> {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { GoogleSignin, isSuccessResponse } = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
    if (!googleConfigured) {
      GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, iosClientId: GOOGLE_IOS_CLIENT_ID || undefined });
      googleConfigured = true;
    }
    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    const token = response.data.idToken;
    if (!token) throw new Error('google_no_token');
    const { data, error } = await supabase().auth.signInWithIdToken({ provider: 'google', token });
    if (error || !data.session) throw error ?? new Error('no_session');
    return toUser(data.session, response.data.user.name ?? '');
  }

  async signOut(): Promise<void> {
    await supabase().auth.signOut({ scope: 'local' });
  }

  async deleteAccount(): Promise<void> {
    const { error } = await supabase().functions.invoke('delete-account', { method: 'POST' });
    if (error) throw error;
    await supabase().auth.signOut({ scope: 'local' });
  }
}
