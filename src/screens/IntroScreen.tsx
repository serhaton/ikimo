/**
 * Kısa tanıtım (bir kez kendiliğinden, sonra Ayarlar'dan istenince): dört sayfada ortak kart,
 * kart türleri, paketler ve widget. Anlatmak yerine gösterir: kalp yarım yarım dolar, gerçek
 * kart bileşenleri sırayla döner, paket renkleri ve damgaları değişir.
 *
 * Hareketi azalt açıksa sayfa içi döngüler durur; içerik aynı kalır.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInRight, FadeOut, FadeOutLeft, FadeOutUp, useReducedMotion } from 'react-native-reanimated';

import { PunchCard } from '@/components/card/PunchCard';
import { Stamp } from '@/components/card/Stamp';
import { AppText, BigButton, Icon, PressableScale, Screen } from '@/components/ui';
import { visiblePacks } from '@/core/seasons';
import type { CardBundle, Punch, ThemeId } from '@/core/types';
import { localDayKey } from '@/core/weekly';
import { PACKS } from '@/data/packs';
import { draftFromTemplate, templateById } from '@/data/templates';
import { deviceRegion, useTranslation, type TranslationKey } from '@/i18n';
import { track } from '@/services/analytics';
import { bundleFromDraft } from '@/services/data/LocalRepository';
import { haptics } from '@/services/haptics';
import { useEntitlements } from '@/services/store';
import { useSettings } from '@/store/settings';
import { paletteFor, palettes, radius, s, spacing } from '@/theme';

import { goHome, useCardWidth } from './actions';
import { WidgetPreview } from './PacksScreen';

const PAGES = ['shared', 'cards', 'packs', 'widget'] as const;
type Page = (typeof PAGES)[number];

/** Sayfa içi döngü: her `ms`'de bir artan sayaç (hareketi azalt açıksa durur). */
function useTick(ms: number, still: boolean): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms, still]);
  return tick;
}

/** 1. Ortak kart: kalbin yarısını sen, yarısını o doldurur; o an bildirim gider. */
function SharedPage({ still }: { still: boolean }) {
  const { t } = useTranslation();
  const palette = palettes.valentine;
  const tick = useTick(1100, still);
  // 0: boş, 1: senin yarın, 2: onun yarısı + bildirim, 3: bekle
  const step = still ? 2 : tick % 4;
  const halves: readonly [boolean, boolean] = [step >= 1, step >= 2];
  useEffect(() => {
    if (step === 1 || step === 2) haptics.tap();
  }, [step]);
  return (
    <View style={{ alignItems: 'center', gap: spacing.lg, minHeight: s(300), justifyContent: 'center' }}>
      <View style={{ height: s(64), alignSelf: 'stretch', justifyContent: 'center' }}>
        {step >= 2 ? (
          <Animated.View entering={FadeInDown.duration(260)} exiting={FadeOutUp.duration(200)} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, backgroundColor: palettes.classic.surfaceAlt }}>
            <View style={{ width: s(36), height: s(36), borderRadius: s(9), backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center' }}>
              <Stamp shape="heart" size={s(22)} state="full" fill={palette.bg} ink={palette.onCard} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyBold" numberOfLines={1}>
                {t('intro.shared.notify', { name: t('demo.partner') })}
              </AppText>
              <AppText variant="caption" color={palettes.classic.muted} numberOfLines={1}>
                {t('intro.shared.notifyBody')}
              </AppText>
            </View>
          </Animated.View>
        ) : null}
      </View>
      <View style={{ width: s(220), height: s(220), borderRadius: radius.card, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center' }}>
        <Stamp shape="heart" size={s(170)} state={halves[0] && halves[1] ? 'full' : 'empty'} fill={palette.bg} ink={palette.onCard} halves={halves} halfColors={['#F6D55C', '#9CCBF5']} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.lg }}>
        <AppText variant="label" color={halves[0] ? '#F6D55C' : palettes.classic.muted}>
          {t('intro.shared.you')}
        </AppText>
        <AppText variant="label" color={halves[1] ? '#9CCBF5' : palettes.classic.muted}>
          {t('demo.partner')}
        </AppText>
      </View>
    </View>
  );
}

/** Örnek kart: hazır kalıptan, birkaç damgayla. */
function sampleCard(templateId: string, language: 'tr' | 'en', slots: readonly number[], period = ''): CardBundle | null {
  const template = templateById(templateId);
  if (!template) return null;
  const bundle = bundleFromDraft({ ...draftFromTemplate(template, language, true), id: `intro-${templateId}` }, { id: 'intro-me', name: '', color: '#F6D55C' });
  const punches: Punch[] = slots.map((slot, i) => ({ cardId: bundle.card.id, slot, userId: 'intro-me', period, note: '', at: i + 1 }));
  return { ...bundle, punches };
}

/** 2. Kart türleri: gerçek kart bileşeni sırayla döner. */
function CardsPage({ still }: { still: boolean }) {
  const { language } = useTranslation();
  const width = useCardWidth();
  const today = localDayKey();
  const samples = useMemo(
    () =>
      [
        sampleCard('classic.punch', language, [0, 1, 2, 3, 4, 5]),
        sampleCard('newyear.bingo', language, [0, 6, 12, 18, 24, 3, 9]),
        sampleCard('classic.chores', language, [0, 1], today),
        sampleCard('valentine.coupons', language, [0, 1, 2]),
      ].filter((x): x is CardBundle => x !== null),
    [language, today],
  );
  const tick = useTick(1900, still);
  const shown = samples[tick % samples.length];
  if (!shown) return null;
  return (
    <View style={{ alignItems: 'center', minHeight: s(420), justifyContent: 'center' }}>
      <Animated.View key={shown.card.id} entering={FadeInRight.duration(320)} exiting={FadeOutLeft.duration(220)}>
        <PunchCard bundle={shown} me="intro-me" width={width} period={shown.card.kind === 'weekly' ? today : undefined} compact={shown.card.kind !== 'bingo'} />
      </Animated.View>
    </View>
  );
}

/** 3. Paketler: renk ve damga sırayla değişir. */
function PacksPage({ still }: { still: boolean }) {
  const { t, language } = useTranslation();
  const entitlements = useEntitlements();
  const showAll = useSettings((x) => x.showAllPacks);
  const packs = useMemo(() => visiblePacks({ region: deviceRegion(), language }, showAll || entitlements.plus), [language, showAll, entitlements.plus]);
  const tick = useTick(1000, still);
  const pack: ThemeId = packs[tick % packs.length] ?? 'classic';
  const palette = paletteFor(pack);
  return (
    <View style={{ alignItems: 'center', gap: spacing.md, minHeight: s(340), justifyContent: 'center' }}>
      <Animated.View key={pack} entering={FadeIn.duration(260)} exiting={FadeOut.duration(200)} style={{ width: s(240), height: s(240), borderRadius: radius.card, backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
        <View style={{ width: s(150), height: s(150), borderRadius: radius.lg, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center' }}>
          <Stamp shape={PACKS[pack].stamp} size={s(96)} state="full" fill={palette.stampFills?.[0] ?? palette.bg} ink={palette.onCard} />
        </View>
        <AppText variant="heading" color={palette.ink}>
          {t(`pack.${pack}.name`)}
        </AppText>
      </Animated.View>
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        {packs.map((id) => (
          <View key={id} style={{ width: s(10), height: s(10), borderRadius: s(5), backgroundColor: id === pack ? paletteFor(id).primary : palettes.classic.line }} />
        ))}
      </View>
    </View>
  );
}

/** 4. Widget: ana ekranda, uygulama simgelerinin arasında. */
function WidgetPage() {
  return (
    <View style={{ alignItems: 'center', minHeight: s(340), justifyContent: 'center' }}>
      <View style={{ padding: spacing.md, borderRadius: radius.card, backgroundColor: palettes.classic.surface, flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
        <Animated.View entering={FadeInDown.springify().damping(14)}>
          <WidgetPreview theme="newyear" />
        </Animated.View>
        <View style={{ gap: spacing.md }}>
          {[0, 1].map((row) => (
            <View key={row} style={{ flexDirection: 'row', gap: spacing.md }}>
              {[0, 1].map((col) => (
                <View key={col} style={{ width: s(56), height: s(56), borderRadius: s(14), backgroundColor: palettes.classic.surfaceAlt }} />
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const TEXT: Record<Page, { title: TranslationKey; body: TranslationKey }> = {
  shared: { title: 'intro.shared.title', body: 'intro.shared.body' },
  cards: { title: 'intro.cards.title', body: 'intro.cards.body' },
  packs: { title: 'intro.packs.title', body: 'intro.packs.body' },
  widget: { title: 'intro.widget.title', body: Platform.OS === 'android' ? 'intro.widget.body.android' : 'intro.widget.body.ios' },
};

export function IntroScreen() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  // ?page=1..4 turu o sayfadan açar (mağaza görüntüsü: ikimo://intro?page=4 → widget sayfası).
  const { page: startPage } = useLocalSearchParams<{ page?: string }>();
  const [index, setIndex] = useState(() => Math.min(PAGES.length - 1, Math.max(0, (Number(startPage) || 1) - 1)));
  const page = PAGES[index] ?? 'shared';
  const last = index === PAGES.length - 1;

  // Görüldü: yarıda kapansa da bir daha kendiliğinden açılmaz (Ayarlar'dan izlenebilir).
  useEffect(() => {
    useSettings.getState().set({ introSeen: true });
    track('intro_open', {});
  }, []);

  const close = () => {
    track('intro_close', { page: index });
    if (router.canGoBack()) router.back();
    else goHome();
  };
  const next = () => {
    haptics.tap();
    if (last) close();
    else setIndex((i) => i + 1);
  };

  return (
    <Screen footer={<BigButton label={last ? t('intro.start') : t('intro.next')} icon={last ? 'check' : 'chevron'} onPress={next} testID="intro-next" />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
        <View style={{ flexDirection: 'row', gap: s(6) }}>
          {PAGES.map((p, i) => (
            <View key={p} style={{ width: i === index ? s(22) : s(8), height: s(8), borderRadius: s(4), backgroundColor: i === index ? palettes.classic.primary : palettes.classic.line }} />
          ))}
        </View>
        {last ? null : (
          <PressableScale onPress={close} accessibilityLabel={t('intro.skip')} testID="intro-skip" hitSlop={12}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(4) }}>
              <AppText variant="label" color={palettes.classic.muted}>
                {t('intro.skip')}
              </AppText>
              <Icon name="close" color={palettes.classic.muted} size={16} />
            </View>
          </PressableScale>
        )}
      </View>
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
        <Animated.View key={`text-${page}`} entering={reduced ? undefined : FadeInDown.duration(280)} style={{ gap: spacing.sm }}>
          <AppText variant="display" accessibilityRole="header">
            {t(TEXT[page].title)}
          </AppText>
          <AppText variant="body" color={palettes.classic.muted}>
            {t(TEXT[page].body)}
          </AppText>
        </Animated.View>
        <View key={`show-${page}`}>
          {page === 'shared' ? <SharedPage still={reduced} /> : page === 'cards' ? <CardsPage still={reduced} /> : page === 'packs' ? <PacksPage still={reduced} /> : <WidgetPage />}
        </View>
      </View>
    </Screen>
  );
}
