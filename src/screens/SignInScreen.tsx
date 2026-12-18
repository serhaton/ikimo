/**
 * Giriş. Açılışta gösterilmez; yalnızca ortak kart gönderirken, davete katılırken ya da
 * yedekleme istenince açılır. Sebep açıkça yazılır ve "Şimdi değil" her zaman vardır.
 * Ortak kart taslağı bekliyorsa giriş yapmadan demo eşle denemek de mümkündür.
 * Bu ekranda reklam yoktur.
 */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, ColorPicker, Field, Notice, Steps } from '@/components/common';
import { AppText, BigButton, goBack, Header, Icon, Screen } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/i18n';
import { authConfigured, isDevAuth, providerAvailable, useAuth, type AuthProvider } from '@/services/auth';
import { saveIdentity, signIn } from '@/services/session';
import { readJson, writeJson } from '@/services/storage';
import { createCard, createDemoCard } from '@/store/cards';
import { setPendingDraft, usePending } from '@/store/pending';
import { useSettings } from '@/store/settings';
import { radius, spacing, useTheme } from '@/theme';

import { replace, resetTo } from './actions';

type Reason = 'share' | 'join' | 'backup';
const TITLE: Record<Reason, TranslationKey> = { share: 'signin.share.title', join: 'signin.join.title', backup: 'signin.backup.title' };
const BODY: Record<Reason, TranslationKey> = { share: 'signin.share.body', join: 'signin.join.body', backup: 'signin.backup.body' };
const IDENTITY_KEY = 'identity.confirmed';

export function SignInScreen() {
  const params = useLocalSearchParams<{ reason?: string; next?: string }>();
  const reason: Reason = params.reason === 'share' || params.reason === 'join' ? params.reason : 'backup';
  const { t } = useTranslation();
  const { colors } = useTheme();
  const user = useAuth((x) => x.user);
  const draft = usePending((x) => x.draft);
  const [busy, setBusy] = useState<AuthProvider | 'demo' | 'finish' | null>(null);
  const [error, setError] = useState(false);
  const [step, setStep] = useState<'providers' | 'identity'>(() => (user && !readJson(IDENTITY_KEY, false) ? 'identity' : 'providers'));
  const [name, setName] = useState(() => useSettings.getState().name);
  const [color, setColor] = useState(() => useSettings.getState().color);

  /** Giriş bitti: bekleyen kart hesapta oluşturulur ve davet ekranına geçilir. */
  const finish = async () => {
    setBusy('finish');
    try {
      const pending = usePending.getState().draft;
      if (pending) {
        const bundle = await createCard(pending, 'account');
        setPendingDraft(null);
        resetTo(`/card/${bundle.card.id}/invite`);
      } else if (params.next) replace(params.next);
      else goBack();
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  const start = async (provider: AuthProvider) => {
    setBusy(provider);
    setError(false);
    try {
      const result = await signIn(provider);
      if (!result) return;
      setName(useSettings.getState().name);
      if (readJson(IDENTITY_KEY, false) && useSettings.getState().name) await finish();
      else setStep('identity');
    } catch {
      setError(true);
    } finally {
      setBusy((b) => (b === provider ? null : b));
    }
  };

  const confirmIdentity = async () => {
    await saveIdentity(name, color);
    writeJson(IDENTITY_KEY, true);
    await finish();
  };

  const demo = async () => {
    if (!draft) return;
    setBusy('demo');
    const bundle = await createDemoCard(draft, t('demo.partner'));
    setPendingDraft(null);
    setBusy(null);
    resetTo(`/card/${bundle.card.id}`);
  };

  if (step === 'identity') {
    return (
      <Screen scroll>
        <Header title={t('signin.identity.title')} />
        <View style={{ gap: spacing.lg }}>
          <AppText variant="body" color={colors.muted}>
            {t('signin.identity.body')}
          </AppText>
          <View style={{ alignItems: 'center' }}>
            <Avatar name={name || '?'} color={color} size={72} />
          </View>
          <Field label={t('profile.name')} value={name} onChangeText={setName} maxLength={40} placeholder={t('profile.name.placeholder')} autoCapitalize="words" testID="identity-name" />
          <ColorPicker label={t('profile.color')} value={color} onChange={setColor} />
          {error ? <Notice text={t('common.offline')} tone={colors.danger} /> : null}
          <BigButton label={t('common.continue')} onPress={() => void confirmIdentity()} busy={busy === 'finish'} disabled={name.trim() === ''} testID="identity-continue" />
        </View>
      </Screen>
    );
  }

  const apple = !isDevAuth && providerAvailable('apple');
  const google = providerAvailable('google');
  return (
    <Screen scroll>
      <Header title="" />
      <View style={{ gap: spacing.lg }}>
        {reason === 'share' && draft ? <Steps labels={[t('steps.card'), t('steps.signIn'), t('steps.invite')]} current={1} /> : null}
        <View style={{ gap: spacing.sm }}>
          <Icon name={reason === 'backup' ? 'shield' : 'people'} color={colors.primary} size={40} />
          <AppText variant="title" accessibilityRole="header">
            {t(TITLE[reason])}
          </AppText>
          <AppText variant="body" color={colors.muted}>
            {t(BODY[reason])}
          </AppText>
        </View>
        {!authConfigured ? <Notice text={t('signin.unavailable')} /> : null}
        {error ? <Notice text={t('signin.error')} tone={colors.danger} /> : null}
        <View style={{ gap: spacing.sm }}>
          {apple ? <BigButton label={t('signin.apple')} tone="secondary" onPress={() => void start('apple')} busy={busy === 'apple'} disabled={busy !== null} testID="signin-apple" /> : null}
          {google ? <BigButton label={isDevAuth ? t('signin.dev') : t('signin.google')} tone="secondary" onPress={() => void start('google')} busy={busy === 'google'} disabled={busy !== null} testID="signin-google" /> : null}
          {authConfigured && !apple && !google ? <Notice text={t('signin.noProvider')} /> : null}
          <BigButton label={t('common.notNow')} tone="ghost" compact onPress={goBack} testID="signin-later" />
        </View>
        {draft && draft.rule !== 'solo' ? (
          <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
            <AppText variant="bodyBold">{t('demo.title')}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {t('demo.hint')}
            </AppText>
            <BigButton label={t('demo.try')} icon="people" tone="secondary" compact onPress={() => void demo()} busy={busy === 'demo'} disabled={busy !== null} testID="signin-demo" />
          </View>
        ) : null}
        <AppText variant="caption" color={colors.muted} center>
          {t('signin.note')}
        </AppText>
      </View>
    </Screen>
  );
}
