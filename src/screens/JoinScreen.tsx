/**
 * Davete katılma. Önizleme giriş gerektirmez: kimin hangi karta çağırdığı görünür. Ad ve renk
 * seçilir; katılmak için giriş gerekir (kart iki tarafta da durabilsin diye). Davetle gelen
 * kullanıcı ilk oturumunda hiç reklam görmez ve hiçbir ödeme duvarına takılmaz.
 */
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { PunchCard } from '@/components/card/PunchCard';
import { Avatar, ColorPicker, Field, Notice } from '@/components/common';
import { AppText, BigButton, goBack, Header, Screen } from '@/components/ui';
import { INVITE_LENGTH, normalizeInviteCode } from '@/core/invite';
import { useTranslation, type TranslationKey } from '@/i18n';
import { authConfigured, isDevAuth, providerAvailable, useAuth, type AuthProvider } from '@/services/auth';
import { JoinError, type InvitePreview } from '@/services/data/types';
import { saveIdentity, signIn } from '@/services/session';
import { writeJson } from '@/services/storage';
import { joinCard, previewInvite } from '@/store/cards';
import { useSettings } from '@/store/settings';
import { spacing, useTheme } from '@/theme';

import { go, goHome, replace, useCardWidth } from './actions';

const PROBLEM: Record<string, TranslationKey> = { expired: 'join.expired', full: 'join.full', not_found: 'join.notFound', offline: 'common.offline' };

export function CodeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const code = normalizeInviteCode(text);
  return (
    <Screen scroll>
      <Header title={t('home.code')} />
      <View style={{ gap: spacing.lg }}>
        <AppText variant="body" color={colors.muted}>
          {t('join.code.body')}
        </AppText>
        <Field label={t('invite.code')} value={text} onChangeText={setText} mono autoCapitalize="characters" autoCorrect={false} maxLength={INVITE_LENGTH + 2} autoFocus placeholder="ABCD2345" testID="code-input" />
        {text.replace(/[\s-]/g, '').length >= INVITE_LENGTH && !code ? <Notice text={t('join.code.invalid')} tone={colors.danger} /> : null}
        <BigButton label={t('common.continue')} disabled={!code} onPress={() => code && go(`/k/${code}`)} testID="code-continue" />
      </View>
    </Screen>
  );
}

export function JoinScreen() {
  const params = useLocalSearchParams<{ code: string }>();
  const code = normalizeInviteCode(params.code ?? '');
  const { t } = useTranslation();
  const { colors } = useTheme();
  const user = useAuth((x) => x.user);
  const width = useCardWidth();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState(() => useSettings.getState().name);
  const [color, setColor] = useState(() => useSettings.getState().color);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Davetle gelen kullanıcının bu oturumu reklamsızdır.
  useEffect(() => {
    const { sessions, invitedSession, set } = useSettings.getState();
    if (invitedSession === null && sessions <= 1) set({ invitedSession: sessions, onboarded: true });
  }, []);

  const load = useCallback(() => {
    if (!code) return;
    previewInvite(code).then(
      (next) => {
        setPreview(next);
        setFailed(false);
      },
      () => setFailed(true),
    );
  }, [code]);
  useEffect(load, [load, user]);

  const join = async (provider?: AuthProvider) => {
    if (!code) return;
    setBusy(true);
    setProblem(null);
    try {
      if (provider) {
        const result = await signIn(provider);
        if (!result) return;
      }
      await saveIdentity(name, color);
      writeJson('identity.confirmed', true);
      const cardId = await joinCard(code);
      replace(`/card/${cardId}`);
    } catch (error) {
      setProblem(error instanceof JoinError ? error.reason : 'offline');
    } finally {
      setBusy(false);
    }
  };

  const status = !code ? 'not_found' : preview?.status;
  const bundle = preview?.bundle ?? null;
  const inviter = bundle?.members.find((m) => m.userId === bundle.card.ownerId) ?? bundle?.members[0];
  const apple = !isDevAuth && providerAvailable('apple');
  const google = providerAvailable('google');
  const ready = name.trim() !== '';

  return (
    <Screen scroll>
      <Header title={t('join.title')} onBack={() => goHome()} />
      <View style={{ gap: spacing.lg }}>
        {failed ? (
          <>
            <Notice text={t('common.offline')} tone={colors.danger} />
            <BigButton label={t('common.error.retry')} tone="secondary" onPress={load} />
          </>
        ) : status === undefined ? (
          <ActivityIndicator color={colors.primary} />
        ) : status === 'member' && bundle ? (
          <>
            <Notice text={t('join.already')} icon="check" />
            <BigButton label={t('waiting.open')} onPress={() => replace(`/card/${bundle.card.id}`)} />
          </>
        ) : status !== 'ok' || !bundle ? (
          <>
            <AppText variant="title" accessibilityRole="header">
              {t(PROBLEM[status] ?? 'join.notFound')}
            </AppText>
            <AppText variant="body" color={colors.muted}>
              {t('join.problem.body')}
            </AppText>
            <BigButton label={t('home.code')} tone="secondary" onPress={() => replace('/k')} />
            <BigButton label={t('home.title')} tone="ghost" compact onPress={() => goHome()} />
          </>
        ) : (
          <>
            <View style={{ gap: spacing.sm }}>
              {inviter ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Avatar name={inviter.name} color={inviter.color} size={36} />
                  <AppText variant="heading" style={{ flex: 1 }} accessibilityRole="header">
                    {t('join.invited', { name: inviter.name })}
                  </AppText>
                </View>
              ) : null}
              <View style={{ alignItems: 'center' }}>
                <PunchCard bundle={bundle} me="" width={width} compact />
              </View>
            </View>
            <Field label={t('profile.name')} value={name} onChangeText={setName} maxLength={40} placeholder={t('profile.name.placeholder')} autoCapitalize="words" testID="join-name" />
            <ColorPicker label={t('profile.color')} value={color} onChange={setColor} />
            {problem ? <Notice text={t(PROBLEM[problem] ?? 'common.offline')} tone={colors.danger} /> : null}
            {user ? (
              <BigButton label={t('join.confirm')} onPress={() => void join()} busy={busy} disabled={!ready} testID="join-confirm" />
            ) : (
              <View style={{ gap: spacing.sm }}>
                <AppText variant="caption" color={colors.muted}>
                  {t('signin.join.body')}
                </AppText>
                {!authConfigured ? <Notice text={t('signin.unavailable')} /> : null}
                {apple ? <BigButton label={t('signin.apple')} tone="secondary" onPress={() => void join('apple')} busy={busy} disabled={!ready} testID="join-apple" /> : null}
                {google ? <BigButton label={isDevAuth ? t('signin.dev') : t('signin.google')} tone="secondary" onPress={() => void join('google')} busy={busy} disabled={!ready} testID="join-google" /> : null}
              </View>
            )}
            <BigButton label={t('common.notNow')} tone="ghost" compact onPress={goBack} />
          </>
        )}
      </View>
    </Screen>
  );
}
