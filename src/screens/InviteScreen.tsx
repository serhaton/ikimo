/**
 * Davet: 6 karakterlik kod ve bağlantı (7 gün geçerli). Sistem paylaşım penceresiyle gönderilir.
 * Karşı taraf henüz yokken ürünü görmek için demo eşle denemek de buradan mümkündür.
 * Bu ekranda reklam yoktur.
 */
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Share, View } from 'react-native';

import { PunchCard } from '@/components/card/PunchCard';
import { Label, Notice, Steps } from '@/components/common';
import { AppText, BigButton, Header, Screen } from '@/components/ui';
import { SITE_URL } from '@/config';
import { inviteUrl } from '@/core/invite';
import { useTranslation } from '@/i18n';
import { createDemoCopy, createInvite } from '@/store/cards';
import { fonts, paletteFor, radius, s, spacing, useTheme } from '@/theme';

import { replace, useCardWidth, useShownCard } from './actions';

export function InviteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { bundle, me } = useShownCard(id);
  const width = useCardWidth();
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    createInvite(id).then(
      (next) => {
        setCode(next);
        setFailed(false);
      },
      () => setFailed(true),
    );
  }, [id]);
  useEffect(load, [load]);

  if (!bundle) {
    return (
      <Screen>
        <Header title={t('invite.title')} />
      </Screen>
    );
  }
  const palette = paletteFor(bundle.card.theme, bundle.card.color);
  const url = code ? inviteUrl(SITE_URL, code) : '';

  const send = async () => {
    if (!code) return;
    try {
      await Share.share({ message: t('invite.message', { title: bundle.card.title, url, code }) });
    } catch {
      // Paylaşım penceresi kapatıldı.
    }
    replace(`/card/${id}/waiting`);
  };

  const demo = async () => {
    setBusy(true);
    try {
      const copy = await createDemoCopy(id, t('demo.partner'));
      replace(`/card/${copy.card.id}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll palette={palette}>
      <Header title={t('invite.title')} onBack={() => replace(`/card/${id}`)} />
      <View style={{ gap: spacing.lg, alignItems: 'center' }}>
        <View style={{ alignSelf: 'stretch' }}>
          <Steps labels={[t('steps.card'), t('steps.signIn'), t('steps.invite')]} current={2} />
        </View>
        <PunchCard bundle={bundle} me={me} width={width} compact />
        <View style={{ alignSelf: 'stretch', gap: spacing.md }}>
          <AppText variant="body" color={colors.muted}>
            {t('invite.body')}
          </AppText>
          <View style={{ alignItems: 'center', gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
            <Label>{t('invite.code')}</Label>
            {code ? (
              <AppText selectable accessibilityLabel={code.split('').join(' ')} style={{ fontFamily: fonts.monoBold, fontSize: s(34), lineHeight: s(42), letterSpacing: s(6) }} testID="invite-code">
                {code}
              </AppText>
            ) : failed ? null : (
              <ActivityIndicator color={colors.primary} />
            )}
            {code ? (
              <AppText variant="caption" color={colors.muted} selectable>
                {url}
              </AppText>
            ) : null}
            <AppText variant="caption" color={colors.muted}>
              {t('invite.expires')}
            </AppText>
          </View>
          {failed ? <Notice text={t('common.offline')} tone={colors.danger} /> : null}
          {failed ? <BigButton label={t('common.error.retry')} tone="secondary" onPress={load} /> : <BigButton label={t('invite.send')} icon="share" onPress={() => void send()} disabled={!code} testID="invite-send" />}
          <BigButton label={t('demo.try')} icon="people" tone="ghost" onPress={() => void demo()} busy={busy} accessibilityHint={t('demo.hint')} testID="invite-demo" />
          <BigButton label={t('invite.later')} tone="ghost" compact onPress={() => replace(`/card/${id}`)} />
        </View>
      </View>
    </Screen>
  );
}
