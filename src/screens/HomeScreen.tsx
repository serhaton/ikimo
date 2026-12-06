/**
 * Kartlarım: kullanıcının kendi kartları. Üstte sayaç etiketi ve başlık, kart listesi,
 * "+ Yeni kart". En altta (kurallar tutuyorsa) tek küçük banner.
 */
import { Redirect, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Label, Notice, Row } from '@/components/common';
import { AdBanner } from '@/components/card/AdBanner';
import { PunchCard } from '@/components/card/PunchCard';
import { AppText, BigButton, Icon, IconButton, PressableScale, Screen } from '@/components/ui';
import { SCREENSHOT_MODE } from '@/config';
import { ownsTheme } from '@/core/limits';
import { featuredPack } from '@/core/seasons';
import { localDayKey } from '@/core/weekly';
import { bannerEligible, type AdUser } from '@/game/adPolicy';
import { deviceRegion, useTranslation } from '@/i18n';
import { seasonsData } from '@/services/account';
import { ads } from '@/services/ads';
import { useAuth } from '@/services/auth';
import { useEntitlements, usePurchasedAnything } from '@/services/store';
import { useCards } from '@/store/cards';
import { confirm } from '@/store/prompt';
import { invitedFirstSession, useSettings } from '@/store/settings';
import { paletteFor, radius, spacing, useTheme } from '@/theme';

import { go, periodOf, useCardWidth, useShownCards } from './actions';

export function HomeScreen() {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const onboarded = useSettings((x) => x.onboarded);
  const sessions = useSettings((x) => x.sessions);
  const migrated = useSettings((x) => x.lastMigrated);
  const pinned = useSettings((x) => x.pinnedCardId);
  const deviceUserId = useSettings((x) => x.deviceUserId);
  const userId = useAuth((x) => x.user?.id);
  const cards = useShownCards();
  const home = useCards((x) => x.home);
  const offline = useCards((x) => x.offline);
  const purchased = usePurchasedAnything();
  const entitlements = useEntitlements();
  const width = useCardWidth();
  const bundles = useCards((x) => x.bundles);
  const archived = useMemo(() => Object.values(bundles).filter((b) => b.card.archived), [bundles]);
  const [showArchived, setShowArchived] = useState(false);

  const adUser: AdUser = useMemo(() => ({ purchasedAnything: purchased, sessionCount: sessions, cardCount: cards.length, invitedFirstSession: invitedFirstSession() }), [purchased, sessions, cards.length]);

  // Banner koşulları ilk kez tutunca: kısa bir açıklama, ardından rıza formu → izleme izni → SDK.
  // Yalnızca ana ekran öndeyken: başka bir ekranın ya da pencerenin üstüne açılmaz (ders A-19).
  const focused = useIsFocused();
  const eligible = bannerEligible(adUser);
  useEffect(() => {
    if (SCREENSHOT_MODE || !focused || !eligible || useSettings.getState().adConsentDone) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void confirm({ icon: 'info', title: t('ads.banner.title'), body: t('ads.banner.body'), confirm: t('common.continue') }).then(() => {
        if (!cancelled) void ads.start();
      });
    }, 900);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [eligible, focused, t]);

  if (!onboarded) return <Redirect href="/welcome" />;

  const featured = featuredPack(seasonsData().seasons, { region: deviceRegion(), language }, localDayKey());
  const showFeatured = featured && !ownsTheme(entitlements, featured);

  return (
    <Screen footer={<AdBanner user={adUser} />} narrow>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginBottom: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Label>{t('home.count', { n: cards.length })}</Label>
          <AppText variant="display" accessibilityRole="header">
            {t('home.title')}
          </AppText>
        </View>
        <IconButton icon="grid" label={t('packs.title')} onPress={() => go('/packs')} />
        <IconButton icon="settings" label={t('settings.title')} onPress={() => go('/settings')} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.lg, alignItems: 'center' }}>
        {offline ? <Notice text={t('home.offline')} icon="clock" /> : null}
        {migrated > 0 ? (
          <PressableScale onPress={() => useSettings.getState().set({ lastMigrated: 0 })} accessibilityLabel={t('home.migrated', { n: migrated })}>
            <Notice text={t('home.migrated', { n: migrated })} icon="check" tone={colors.primary} />
          </PressableScale>
        ) : null}
        {showFeatured ? (
          <PressableScale onPress={() => go(`/packs/${featured}`)} accessibilityLabel={t('home.featured', { pack: t(`pack.${featured}.name`) })} style={{ alignSelf: 'stretch' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: paletteFor(featured).bg, borderWidth: 1, borderColor: paletteFor(featured).line }}>
              <View style={{ width: spacing.lg, height: spacing.lg, borderRadius: spacing.sm, backgroundColor: paletteFor(featured).card }} />
              <AppText variant="bodyBold" color={paletteFor(featured).ink} style={{ flex: 1 }}>
                {t('home.featured', { pack: t(`pack.${featured}.name`) })}
              </AppText>
              <Icon name="chevron" color={paletteFor(featured).muted} size={18} />
            </View>
          </PressableScale>
        ) : null}
        {cards.length === 0 ? (
          <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }}>
            <AppText variant="heading" center>
              {t('home.empty.title')}
            </AppText>
            <AppText variant="body" color={colors.muted} center>
              {t('home.empty.body')}
            </AppText>
          </View>
        ) : null}
        {cards.map((bundle) => (
          <PressableScale key={bundle.card.id} onPress={() => go(`/card/${bundle.card.id}`)} accessibilityLabel={bundle.card.title} accessibilityHint={t('home.open')} testID={`card-${bundle.card.id}`}>
            <PunchCard
              bundle={bundle}
              me={home[bundle.card.id] === 'account' && userId ? userId : deviceUserId}
              period={periodOf(bundle)}
              width={width}
              compact
              footer={
                pinned === bundle.card.id || bundle.card.rule !== 'solo' ? (
                  <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                    {bundle.card.rule !== 'solo' ? <Icon name="people" color={paletteFor(bundle.card.theme, bundle.card.color).onCard} size={15} /> : null}
                    {pinned === bundle.card.id ? <Icon name="pin" color={paletteFor(bundle.card.theme, bundle.card.color).onCard} size={15} /> : null}
                  </View>
                ) : undefined
              }
            />
          </PressableScale>
        ))}
        {archived.length > 0 ? (
          <View style={{ alignSelf: 'stretch' }}>
            <Row icon="doc" title={t('home.archived', { n: archived.length })} onPress={() => setShowArchived((v) => !v)} />
            {showArchived ? archived.map((b) => <Row key={b.card.id} title={b.card.title} onPress={() => go(`/card/${b.card.id}/edit`)} />) : null}
          </View>
        ) : null}
        <View style={{ alignSelf: 'stretch', gap: spacing.sm }}>
          <BigButton label={t('home.new')} icon="plus" onPress={() => go('/new')} testID="new-card" />
          <BigButton label={t('home.code')} tone="ghost" compact icon="key" onPress={() => go('/k')} testID="enter-code" />
        </View>
      </ScrollView>
    </Screen>
  );
}
