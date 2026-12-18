/**
 * Kartlarım: kullanıcının kendi kartları. Üstte sayaç etiketi ve başlık, kart listesi, çiftler
 * için öne çıkan kart (14 Şubat döneminde "14 şey"), "+ Yeni kart", davet kodu ve paketler.
 * En altta (kurallar tutuyorsa) tek küçük banner.
 */
import { Redirect, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Group, Label, Notice, Row, Tag } from '@/components/common';
import { AdBanner } from '@/components/card/AdBanner';
import { PunchCard } from '@/components/card/PunchCard';
import { Stamp } from '@/components/card/Stamp';
import { AppText, BigButton, Icon, IconButton, PressableScale, Screen } from '@/components/ui';
import { SCREENSHOT_MODE } from '@/config';
import { ownsTheme } from '@/core/limits';
import { daysUntil, featuredPack, valentineDay } from '@/core/seasons';
import { localDayKey } from '@/core/weekly';
import { PACKS } from '@/data/packs';
import { coupleTemplateId } from '@/data/templates';
import { bannerEligible, type AdUser } from '@/game/adPolicy';
import { deviceRegion, useTranslation } from '@/i18n';
import { seasonsData } from '@/services/account';
import { ads } from '@/services/ads';
import { useAuth } from '@/services/auth';
import { useEntitlements, usePurchasedAnything } from '@/services/store';
import { useCards } from '@/store/cards';
import { confirm } from '@/store/prompt';
import { invitedFirstSession, useSettings } from '@/store/settings';
import { paletteFor, palettes, radius, s, spacing, ThemeProvider, useTheme } from '@/theme';

import { go, periodOf, useCardWidth, useShownCards } from './actions';

/** Öne çıkan çift kartındaki süs: dolu, yarım ve boş kalpler. */
const HERO_HEARTS: readonly (readonly [boolean, boolean])[] = [[true, true], [true, true], [true, false], [false, false], [false, false]];

export function HomeScreen() {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const onboarded = useSettings((x) => x.onboarded);
  const sessions = useSettings((x) => x.sessions);
  const migrated = useSettings((x) => x.lastMigrated);
  const pinned = useSettings((x) => x.pinnedCardId);
  const coupleHidden = useSettings((x) => x.coupleHeroHidden);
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
  const today = localDayKey();
  const coupleId = coupleTemplateId(today);
  const hasCouple = cards.some((b) => b.card.rule === 'pair');
  const showCouple = !hasCouple && !coupleHidden;
  const valentine = coupleId === 'valentine.fourteen';
  const love = palettes.valentine;
  const hero = showCouple ? (
          <View style={{ alignSelf: 'stretch', borderRadius: radius.card, backgroundColor: love.card, padding: spacing.md, gap: spacing.sm }} testID="couple-hero">
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
              <View style={{ flex: 1, gap: s(4) }}>
                <Tag text={valentine ? t('home.couple.countdown', { n: daysUntil(today, valentineDay(today)) }) : t('home.couple.tag')} color={love.onCard} />
                <AppText variant="title" color={love.onCard}>
                  {valentine ? t('home.couple.valentine.title') : t('home.couple.title')}
                </AppText>
              </View>
              <IconButton icon="close" label={t('home.couple.hide')} plain color={love.onCard} onPress={() => useSettings.getState().set({ coupleHeroHidden: true })} />
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm }} accessible={false} importantForAccessibility="no-hide-descendants">
              {HERO_HEARTS.map((halves, index) => (
                <Stamp key={index} shape="heart" size={s(34)} state="empty" fill={love.bg} ink={love.onCard} halves={halves} halfColors={love.halves ?? undefined} />
              ))}
            </View>
            <AppText variant="body" color={love.onCard}>
              {valentine ? t('home.couple.valentine.body') : t('home.couple.body')}
            </AppText>
            <ThemeProvider value={{ colors: { ...love, primary: love.bg, primaryShadow: '#12040A', onPrimary: love.ink } }}>
              <BigButton label={t('home.couple.start')} icon="heart" onPress={() => go(`/new?template=${coupleId}`)} testID="couple-start" />
            </ThemeProvider>
            {valentine ? (
              <PressableScale onPress={() => go('/packs/valentine')} accessibilityLabel={t('home.couple.pack')} testID="couple-pack">
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, minHeight: s(36) }}>
                  <AppText variant="label" color={love.onCard}>
                    {t('home.couple.pack')}
                  </AppText>
                  <Icon name="chevron" color={love.onCard} size={14} />
                </View>
              </PressableScale>
            ) : null}
          </View>
          ) : null;
  const showFeatured = featured && !ownsTheme(entitlements, featured) && !(showCouple && valentine && featured === 'valentine');

  return (
    <Screen footer={<AdBanner user={adUser} />} narrow>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginBottom: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Label>{t('home.count', { n: cards.length })}</Label>
          <AppText variant="display" accessibilityRole="header">
            {t('home.title')}
          </AppText>
        </View>
        <IconButton icon="settings" label={t('settings.title')} onPress={() => go('/settings')} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.lg, alignItems: 'center' }}>
        {offline ? <Notice text={t('home.offline')} icon="clock" /> : null}
        {migrated > 0 ? (
          <PressableScale onPress={() => useSettings.getState().set({ lastMigrated: 0 })} accessibilityLabel={t('home.migrated', { n: migrated })}>
            <Notice text={t('home.migrated', { n: migrated })} icon="check" tone={colors.primary} />
          </PressableScale>
        ) : null}
        {/* 14 Şubat döneminde öneri en üstte; yılın kalanında kartların altında. */}
        {valentine ? hero : null}
        {cards.length === 0 ? (
          <View style={{ alignSelf: 'stretch', gap: spacing.sm, paddingVertical: spacing.sm }}>
            <AppText variant="heading">{t('home.empty.title')}</AppText>
            {(['home.how.1', 'home.how.2', 'home.how.3'] as const).map((key, index) => (
              <View key={key} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
                <AppText variant="counter" color={colors.primary}>
                  {index + 1}
                </AppText>
                <AppText variant="body" color={colors.muted} style={{ flex: 1 }}>
                  {t(key)}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
        {cards.map((bundle) => {
          const onCard = paletteFor(bundle.card.theme, bundle.card.color).onCard;
          const sharedCard = bundle.card.rule !== 'solo';
          const waiting = sharedCard && !bundle.card.singleDevice && !bundle.card.demo && bundle.members.length < 2;
          return (
            <PressableScale key={bundle.card.id} onPress={() => go(`/card/${bundle.card.id}`)} accessibilityLabel={bundle.card.title} accessibilityHint={t('home.open')} testID={`card-${bundle.card.id}`}>
              <PunchCard
                bundle={bundle}
                me={home[bundle.card.id] === 'account' && userId ? userId : deviceUserId}
                period={periodOf(bundle)}
                width={width}
                compact
                footer={
                  pinned === bundle.card.id || sharedCard ? (
                    <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                      {sharedCard ? <Icon name="people" color={onCard} size={15} /> : null}
                      {waiting ? (
                        <AppText variant="caption" color={onCard} style={{ flex: 1 }}>
                          {t('home.card.waiting')}
                        </AppText>
                      ) : null}
                      {pinned === bundle.card.id ? <Icon name="pin" color={onCard} size={15} /> : null}
                    </View>
                  ) : undefined
                }
              />
            </PressableScale>
          );
        })}
        {valentine ? null : hero}
        {showFeatured ? (
          <PressableScale onPress={() => go(`/packs/${featured}`)} accessibilityLabel={t('home.featured', { pack: t(`pack.${featured}.name`) })} style={{ alignSelf: 'stretch' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: paletteFor(featured).bg, borderWidth: 1, borderColor: paletteFor(featured).line }}>
              <View style={{ width: s(36), height: s(36), borderRadius: spacing.sm, backgroundColor: paletteFor(featured).card, alignItems: 'center', justifyContent: 'center' }}>
                <Stamp shape={PACKS[featured].stamp} size={s(22)} state="full" fill={paletteFor(featured).stampFills?.[0] ?? paletteFor(featured).bg} ink={paletteFor(featured).onCard} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="bodyBold" color={paletteFor(featured).ink}>
                  {t('home.featured', { pack: t(`pack.${featured}.name`) })}
                </AppText>
                <AppText variant="caption" color={paletteFor(featured).muted}>
                  {t(`pack.${featured}.tagline`)}
                </AppText>
              </View>
              <Icon name="chevron" color={paletteFor(featured).muted} size={18} />
            </View>
          </PressableScale>
        ) : null}
        {archived.length > 0 ? (
          <View style={{ alignSelf: 'stretch' }}>
            <Row icon="doc" title={t('home.archived', { n: archived.length })} onPress={() => setShowArchived((v) => !v)} />
            {showArchived ? archived.map((b) => <Row key={b.card.id} title={b.card.title} onPress={() => go(`/card/${b.card.id}/edit`)} />) : null}
          </View>
        ) : null}
        <View style={{ alignSelf: 'stretch', gap: spacing.md }}>
          <BigButton label={t('home.new')} icon="plus" onPress={() => go('/new')} testID="new-card" />
          <Group>
            <Row icon="key" title={t('home.code')} detail={t('home.code.detail')} onPress={() => go('/k')} testID="enter-code" />
            <Row icon="grid" title={t('packs.title')} detail={t('home.packs.detail')} onPress={() => go('/packs')} testID="open-packs" />
          </Group>
        </View>
      </ScrollView>
    </Screen>
  );
}
