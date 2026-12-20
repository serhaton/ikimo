/**
 * Ayarlar: hesap, bildirimler, iftar sayacı, dil, satın alımlar, gizlilik ve destek.
 * Hesap silme uygulamanın içindedir (mağaza kuralı): onaydan sonra hesap ve bütün verisi silinir.
 */
import { useState } from 'react';
import { View } from 'react-native';

import { Group, Notice, Row, Toggle } from '@/components/common';
import { AppText, Header, Screen, Segmented } from '@/components/ui';
import { APP_NAME, DEV_TOOLS } from '@/config';
import { packMatchesLocale } from '@/core/seasons';
import { deviceRegion, useTranslation, type LanguagePreference } from '@/i18n';
import { showAdPrivacyOptions, useAdPrivacyOptions } from '@/services/ads';
import { appVersion } from '@/services/appVersion';
import { authConfigured, useAuth } from '@/services/auth';
import { links, openLink } from '@/services/links';
import { notifications } from '@/services/notifications';
import { review } from '@/services/review';
import { deleteAccount, saveNotifyPrefs, signOut } from '@/services/session';
import { useEntitlements, usePurchasedAnything } from '@/services/store';
import { ask, confirm } from '@/store/prompt';
import { useSettings } from '@/store/settings';
import { spacing, useTheme } from '@/theme';

import { go } from './actions';
import { usePurchase } from './PacksScreen';
import { RUN_KEY } from '@/services/background';
import { readJson } from '@/services/storage';
import { lastWidgetSync } from '@/services/widgets';

/** Deneme derlemelerinde: arka plan görevi ve widget en son ne zaman çalıştı. Mağaza derlemesinde görünmez. */
const DIAGNOSTICS = __DEV__ || process.env.EXPO_PUBLIC_TEST_ADS === '1';
const clock = (at: number | null | undefined): string => (at ? new Date(at).toLocaleTimeString() : '–');
function diagnostics(): string {
  const sync = lastWidgetSync();
  return `bg task ${clock(readJson<number | null>(RUN_KEY, null))} · widget ${clock(sync?.at)}${sync?.background ? ' (bg)' : ''}`;
}

export function SettingsScreen() {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const settings = useSettings();
  const user = useAuth((x) => x.user);
  const entitlements = useEntitlements();
  const purchased = usePurchasedAnything();
  const adPrivacy = useAdPrivacyOptions();
  const { restoreAll } = usePurchase();
  const [busy, setBusy] = useState(false);
  const ramadanListed = settings.showAllPacks || entitlements.plus || packMatchesLocale('ramadan', { region: deviceRegion(), language });

  /** Bildirim ayarı açılırken izin yoksa önce açıklama, sonra sistem penceresi. */
  const toggleNotify = async (patch: { notifyPartner?: boolean; notifyTurn?: boolean; quietHours?: boolean }) => {
    const turningOn = patch.notifyPartner === true || patch.notifyTurn === true;
    if (turningOn && !(await notifications.granted())) {
      const ok = await confirm({ icon: 'bell', title: t('notify.explain.title'), body: t('notify.explain.body'), confirm: t('notify.explain.confirm'), cancel: t('common.notNow') });
      if (!ok || !(await notifications.request())) {
        await confirm({ title: t('settings.notify.denied'), confirm: t('common.ok') });
        return;
      }
    }
    saveNotifyPrefs(patch);
  };

  const out = async () => {
    if (!(await confirm({ icon: 'out', title: t('settings.signOut.title'), body: t('settings.signOut.body'), confirm: t('settings.signOut'), cancel: t('common.cancel') }))) return;
    setBusy(true);
    await signOut().catch(() => undefined);
    setBusy(false);
  };

  const remove = async () => {
    const word = t('settings.delete.word');
    const answer = await ask({ icon: 'trash', title: t('settings.delete.title'), body: t('settings.delete.body', { word }), confirm: t('settings.delete.confirm'), cancel: t('common.cancel'), danger: true, input: { placeholder: word } });
    if (!answer.ok) return;
    if (answer.text.trim().toLocaleUpperCase(language) !== word.toLocaleUpperCase(language)) {
      await confirm({ title: t('settings.delete.mismatch', { word }), confirm: t('common.ok') });
      return;
    }
    setBusy(true);
    try {
      await deleteAccount();
      await confirm({ icon: 'check', title: t('settings.delete.done'), body: entitlements.plus ? t('settings.delete.subscription') : undefined, confirm: t('common.ok') });
    } catch {
      await confirm({ title: t('common.error.title'), body: t('settings.delete.failed'), confirm: t('common.ok') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Header title={t('settings.title')} />
      <View style={{ gap: spacing.lg, opacity: busy ? 0.5 : 1 }} pointerEvents={busy ? 'none' : 'auto'}>
        <Group title={t('settings.account')}>
          <Row icon="person" title={settings.name || t('profile.title')} detail={t('profile.row')} onPress={() => go('/profile')} testID="open-profile" />
          {user ? (
            <>
              <Row icon="shield" title={t('settings.signedIn')} detail={user.email ?? t(`settings.provider.${user.provider}`)} />
              <Row icon="out" title={t('settings.signOut')} onPress={() => void out()} testID="sign-out" />
              <Row icon="trash" title={t('settings.delete')} danger onPress={() => void remove()} testID="delete-account" />
            </>
          ) : (
            <Row icon="shield" title={t('settings.backup')} detail={authConfigured ? t('settings.backup.detail') : t('signin.unavailable')} onPress={() => go('/sign-in?reason=backup')} testID="backup" />
          )}
        </Group>

        <Group title={t('settings.notifications')}>
          <Toggle label={t('settings.notify.partner')} value={settings.notifyPartner} onChange={(notifyPartner) => void toggleNotify({ notifyPartner })} />
          <Toggle label={t('settings.notify.turn')} value={settings.notifyTurn} onChange={(notifyTurn) => void toggleNotify({ notifyTurn })} />
          <Toggle label={t('settings.notify.quiet')} value={settings.quietHours} onChange={(quietHours) => void toggleNotify({ quietHours })} />
          <AppText variant="caption" color={colors.muted}>
            {user ? t('settings.notify.note') : t('settings.notify.signedOut')}
          </AppText>
        </Group>

        <Group title={t('settings.general')}>
          <AppText variant="bodyBold">{t('settings.language')}</AppText>
          <Segmented<LanguagePreference> options={[{ value: 'system', label: t('settings.language.system') }, { value: 'tr', label: 'Türkçe' }, { value: 'en', label: 'English' }]} value={settings.language} onChange={(value) => settings.set({ language: value })} />
          <Toggle label={t('settings.sound')} value={settings.sfx} onChange={(sfx) => settings.set({ sfx })} />
          <Toggle label={t('settings.haptics')} value={settings.haptics} onChange={(haptics) => settings.set({ haptics })} />
          <Row icon="play" title={t('settings.intro')} onPress={() => go('/intro')} testID="open-intro" />
          <Toggle label={t('settings.showAll')} value={settings.showAllPacks} onChange={(showAllPacks) => settings.set({ showAllPacks })} />
          {ramadanListed ? <Row icon="moon" title={t('settings.iftar')} detail={settings.iftar.enabled ? (settings.place?.name ?? t('settings.iftar.noPlace')) : t('settings.off')} onPress={() => go('/settings/iftar')} testID="open-iftar" /> : null}
        </Group>

        <Group title={t('settings.purchases')}>
          <Row icon="grid" title={t('packs.title')} onPress={() => go('/packs')} />
          <Row icon="crown" title={t('plus.title')} detail={entitlements.plus ? t('plus.active') : undefined} onPress={() => go('/plus')} />
          <Row icon="undo" title={t('store.restore')} onPress={() => void restoreAll()} testID="restore" />
          <Row icon="settings" title={t('settings.manage')} onPress={() => openLink(links.manageSubscriptions())} testID="manage-subscription" />
          {purchased ? <Notice text={t('settings.adsRemoved')} icon="check" /> : null}
        </Group>

        <Group title={t('settings.about')}>
          {adPrivacy ? <Row icon="eye" title={t('settings.adPrivacy')} onPress={() => void showAdPrivacyOptions()} testID="ad-privacy" /> : null}
          <Row icon="shield" title={t('settings.privacy')} onPress={() => openLink(links.privacy(language))} />
          <Row icon="doc" title={t('settings.terms')} onPress={() => openLink(links.terms(language))} />
          <Row icon="info" title={t('settings.support')} onPress={() => openLink(links.support(language))} />
          <Row icon="flag" title={t('settings.report')} onPress={() => openLink(links.report(appVersion))} testID="report" />
          <Row icon="star" title={t('settings.rate')} onPress={() => void review.openStorePage()} />
          {DEV_TOOLS ? <Row icon="bolt" title="Dev" onPress={() => go('/dev?reset=1')} /> : null}
        </Group>
        <AppText variant="caption" color={colors.muted} center>
          {APP_NAME} {appVersion}
        </AppText>
        {DIAGNOSTICS ? (
          <AppText variant="caption" color={colors.muted} center testID="diagnostics">
            {diagnostics()}
          </AppText>
        ) : null}
      </View>
    </Screen>
  );
}
