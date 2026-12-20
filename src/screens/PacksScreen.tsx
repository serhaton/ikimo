/**
 * Paketler: Klasik, Ramazan ve Paskalya ücretsizdir; diğerleri tek seferlik satın alınır. Paket
 * görünümü kalıcı açar ve paket temalarıyla her türden bir ortak kart daha açtırır; reklamı
 * kaldırmaz (onu yalnızca Plus yapar). Bunlar satın alma düğmesinin yanında açıkça yazar. Paket ekranı o paketin
 * renklerine bürünür ve örnek kartı ile widget görünümünü gösterir. Sahip olunmayan paket,
 * ödüllü reklamla tek bir kartta 48 saat denenebilir (düğme üstünde ödülü yazar).
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { PunchCard } from '@/components/card/PunchCard';
import { Stamp } from '@/components/card/Stamp';
import { Group, Label, Notice, Row, Tag } from '@/components/common';
import { PackGives } from '@/components/common/Plans';
import { AppText, BigButton, Header, Icon, PressableScale, Screen } from '@/components/ui';
import { isFreeTheme, ownsTheme, ownsThemeForever } from '@/core/limits';
import { featuredPack, visiblePacks } from '@/core/seasons';
import { THEME_IDS, type ThemeId } from '@/core/types';
import { localDayKey } from '@/core/weekly';
import { PACKS } from '@/data/packs';
import { type ProductId } from '@/data/products';
import { draftFromTemplate, templatesFor } from '@/data/templates';
import { canOfferRewarded } from '@/game/adPolicy';
import { deviceRegion, useTranslation } from '@/i18n';
import { seasonsData } from '@/services/account';
import { useRewardedOfferable } from '@/services/ads';
import { track } from '@/services/analytics';
import { bundleFromDraft } from '@/services/data/LocalRepository';
import { buy, restore, useEntitlements, useStore } from '@/services/store';
import { confirm } from '@/store/prompt';
import { useSettings } from '@/store/settings';
import { fonts, paletteFor, radius, s, spacing, useTheme } from '@/theme';

import { adUserNow, go, useCardWidth } from './actions';

/** Satın alma düğmesinin ortak akışı; sonucu dürüstçe söyler. */
export function usePurchase(): { busy: ProductId | 'restore' | null; purchase: (id: ProductId) => Promise<boolean>; restoreAll: () => Promise<void> } {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<ProductId | 'restore' | null>(null);
  const purchase = async (id: ProductId) => {
    setBusy(id);
    try {
      const result = await buy(id);
      if (result.status === 'purchased') {
        await confirm({ icon: 'check', title: t('store.thanks.title'), body: t(id.startsWith('plus.') ? 'store.thanks.plus' : 'store.thanks.body'), confirm: t('common.ok') });
        return true;
      }
      if (result.status === 'pending') await confirm({ icon: 'clock', title: t('store.pending.title'), body: t('store.pending.body'), confirm: t('common.ok') });
      if (result.status === 'failed') await confirm({ title: t('store.failed.title'), body: t('store.failed.body'), confirm: t('common.ok') });
      return false;
    } finally {
      setBusy(null);
    }
  };
  const restoreAll = async () => {
    setBusy('restore');
    const result = await restore();
    setBusy(null);
    await confirm({ title: t(`store.restore.${result}`), confirm: t('common.ok') });
  };
  return { busy, purchase, restoreAll };
}

export function PacksScreen() {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const showAll = useSettings((x) => x.showAllPacks);
  const entitlements = useEntitlements();
  const prices = useStore((x) => x.prices);
  const settled = useStore((x) => x.settled);
  const { busy, purchase, restoreAll } = usePurchase();
  const locale = useMemo(() => ({ region: deviceRegion(), language }), [language]);
  // Plus'ta bütün paketler açıktır; bölgeye göre gizlenmez.
  const packs = visiblePacks(locale, showAll || entitlements.plus);
  const featured = featuredPack(seasonsData().seasons, locale, localDayKey());
  const ordered = featured && packs.includes(featured) ? [featured, ...packs.filter((p) => p !== featured)] : packs;
  const ownsAll = entitlements.packs.includes('all') || THEME_IDS.every((id) => ownsTheme(entitlements, id));
  const allPrice = prices['pack.all'];

  return (
    <Screen scroll>
      <Header title={t('packs.title')} />
      <View style={{ gap: spacing.md }}>
        {ordered.map((id) => {
          const palette = paletteFor(id);
          const owned = ownsTheme(entitlements, id);
          const product = PACKS[id].product;
          return (
            <PressableScale key={id} onPress={() => go(`/packs/${id}`)} accessibilityLabel={t(`pack.${id}.name`)} testID={`pack-${id}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.card, backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.line }}>
                <View style={{ width: s(64), height: s(64), borderRadius: radius.md, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center' }}>
                  <Stamp shape={PACKS[id].stamp} size={s(36)} state="full" fill={palette.stampFills?.[0] ?? palette.bg} ink={palette.onCard} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                    <AppText variant="heading" color={palette.ink}>
                      {t(`pack.${id}.name`)}
                    </AppText>
                    {featured === id ? <Tag text={t('packs.featured')} color={palette.primary} /> : null}
                  </View>
                  <AppText variant="caption" color={palette.muted}>
                    {t(`pack.${id}.tagline`)}
                  </AppText>
                </View>
                <AppText variant="counter" color={palette.ink}>
                  {isFreeTheme(id) ? t('packs.free') : ownsThemeForever(entitlements, id) ? t('packs.owned') : owned ? t('packs.plus') : product ? (prices[product]?.display ?? '') : ''}
                </AppText>
              </View>
            </PressableScale>
          );
        })}

        {!entitlements.plus ? (
          <Group title={t('packs.gives.title')}>
            <PackGives />
            <Row icon="crown" title={t('limit.compare')} onPress={() => go('/plus')} testID="packs-compare" />
          </Group>
        ) : null}

        {!ownsAll ? (
          <Group title={t('packs.all.title')}>
            <AppText variant="body" color={colors.muted}>
              {t('packs.all.body')}
            </AppText>
            <BigButton label={t('packs.all.buy')} sublabel={allPrice?.display} disabled={!allPrice} busy={busy === 'pack.all'} onPress={() => void purchase('pack.all')} testID="buy-all" />
            {!allPrice && settled ? <Notice text={t('store.unavailable')} /> : null}
          </Group>
        ) : null}

        <Group>
          <Row icon="crown" title={t('plus.title')} detail={entitlements.plus ? t('plus.active') : t('plus.row')} onPress={() => go('/plus')} testID="open-plus" />
          <Row icon="undo" title={t('store.restore')} onPress={() => void restoreAll()} testID="restore" />
        </Group>
        <AppText variant="caption" color={colors.muted} center>
          {t('packs.note')}
        </AppText>
      </View>
    </Screen>
  );
}

/** Widget'ın küçük boydaki görünümü (temsili; gerçek widget sistem tarafından çizilir). */
export function WidgetPreview({ theme }: { theme: ThemeId }) {
  const { t } = useTranslation();
  const palette = paletteFor(theme);
  const size = s(150);
  return (
    <View style={{ width: size, height: size, borderRadius: s(30), backgroundColor: palette.card, padding: s(14), justifyContent: 'space-between' }} accessible accessibilityLabel={t('packs.widget')}>
      <AppText maxFontSizeMultiplier={1} color={palette.onCard} style={{ fontFamily: fonts.black, fontSize: s(15), lineHeight: s(18) }} numberOfLines={2}>
        {t(`pack.${theme}.name`)}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s(4) }}>
        {Array.from({ length: 10 }, (_, i) => (
          <Stamp key={i} shape={PACKS[theme].stamp} size={s(19)} state={i < 6 ? 'full' : 'empty'} fill={palette.stampFills ? palette.stampFills[i % palette.stampFills.length]! : palette.bg} ink={palette.onCard} />
        ))}
      </View>
      <AppText maxFontSizeMultiplier={1} color={palette.onCard} style={{ fontFamily: fonts.monoBold, fontSize: s(13) }}>
        6/10
      </AppText>
    </View>
  );
}

export function PackScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id: ThemeId = (THEME_IDS as readonly string[]).includes(params.id) ? (params.id as ThemeId) : 'classic';
  useEffect(() => track('pack_view', { pack: id }), [id]);
  const { t, language } = useTranslation();
  const entitlements = useEntitlements();
  const prices = useStore((x) => x.prices);
  const settled = useStore((x) => x.settled);
  const offerable = useRewardedOfferable();
  const { busy, purchase } = usePurchase();
  const width = useCardWidth();
  const palette = paletteFor(id);
  const templates = templatesFor(id);
  const owned = ownsTheme(entitlements, id);
  const product = PACKS[id].product;
  const price = product ? prices[product] : undefined;
  const partner = t('demo.partner');
  const sample = useMemo(() => {
    const template = templatesFor(id)[0];
    if (!template) return null;
    const pair = template.rule === 'pair';
    const guest = pair ? ({ id: 'sample-partner', name: partner, color: '#F7A8C4', role: 'member' } as const) : undefined;
    const bundle = bundleFromDraft({ ...draftFromTemplate(template, language, true), id: 'sample', guest }, { id: 'sample-me', name: '', color: '#F6D55C' });
    const fill = Math.min(4, bundle.card.slots - 1);
    const mark = (slot: number, userId: string, at: number) => ({ cardId: 'sample', slot, userId, period: '', note: '', at });
    // Ortak kart örneğinde iki dolu, bir yarım kalp: nasıl dolduğu görünsün.
    const punches = pair
      ? [mark(0, 'sample-me', 1), mark(0, 'sample-partner', 2), mark(1, 'sample-me', 3), mark(1, 'sample-partner', 4), mark(2, 'sample-me', 5)]
      : Array.from({ length: fill }, (_, slot) => mark(bundle.card.kind === 'bingo' ? slot * 6 : slot, 'sample-me', slot + 1));
    return { ...bundle, punches };
  }, [id, language, partner]);
  const trialOffer = !owned && offerable && canOfferRewarded('themeTrial', 'packDetail', adUserNow());

  const first = templates[0];
  const firstTitle = first ? draftFromTemplate(first, language, true).title : '';

  return (
    <Screen scroll palette={palette}>
      <Header title={t(`pack.${id}.name`)} />
      <View style={{ gap: spacing.lg }}>
        <AppText variant="body" color={palette.muted}>
          {t(`pack.${id}.body`)}
        </AppText>
        {sample ? (
          <View style={{ alignItems: 'center' }}>
            <PunchCard bundle={sample} me="sample-me" width={width} compact={sample.card.kind !== 'bingo'} />
          </View>
        ) : null}

        {id === 'valentine' ? (
          <Group title={t('packs.how')}>
            {(['pack.valentine.how.1', 'pack.valentine.how.2', 'pack.valentine.how.3'] as const).map((key, index) => (
              <View key={key} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', paddingVertical: spacing.xs }}>
                <AppText variant="counter" color={palette.primary}>
                  {index + 1}
                </AppText>
                <AppText variant="body" style={{ flex: 1 }}>
                  {t(key)}
                </AppText>
              </View>
            ))}
          </Group>
        ) : null}

        {first ? (
          <View style={{ gap: spacing.sm }}>
            <BigButton label={t('packs.start')} sublabel={firstTitle} icon={first.rule === 'pair' ? 'heart' : 'plus'} onPress={() => go(`/new?template=${first.id}`)} testID={`use-${first.id}`} />
            <AppText variant="caption" color={palette.muted} center>
              {owned ? t('packs.start.note.owned') : t('packs.start.note')}
            </AppText>
          </View>
        ) : null}

        {templates.length > 1 ? (
          <Group title={t('packs.templates')}>
            {templates.slice(1).map((template) => (
              <Row key={template.id} title={draftFromTemplate(template, language, true).title} detail={template.blurb[language]} onPress={() => go(`/new?template=${template.id}`)} testID={`use-${template.id}`} />
            ))}
          </Group>
        ) : null}

        <View style={{ gap: spacing.md }}>
          <Label>{t('packs.look')}</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <WidgetPreview theme={id} />
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Icon name="widget" color={palette.primary} />
              <Label>{t('packs.widget')}</Label>
              <AppText variant="caption" color={palette.muted}>
                {t('packs.widget.note')}
              </AppText>
            </View>
          </View>
          {isFreeTheme(id) ? (
            <Notice text={t('packs.free.note')} icon="check" />
          ) : ownsThemeForever(entitlements, id) ? (
            <Notice text={t('packs.owned.note')} icon="check" />
          ) : owned ? (
            <Notice text={t('packs.plus.note')} icon="crown" />
          ) : (
            <View style={{ gap: spacing.sm }}>
              <BigButton label={t('packs.buy', { pack: t(`pack.${id}.name`) })} sublabel={price?.display} tone="secondary" disabled={!price || !product} busy={busy === product} onPress={() => product && void purchase(product)} testID="buy-pack" />
              {!price && settled ? <Notice text={t('store.unavailable')} /> : null}
              {trialOffer && first ? <BigButton label={t('new.theme.trial')} icon="play" tone="ghost" compact onPress={() => go(`/new?template=${first.id}`)} testID="pack-trial" /> : null}
              <AppText variant="caption" color={palette.muted} center>
                {t('packs.once')}
              </AppText>
              <Group title={t('packs.gives.title')}>
                <PackGives />
                <Row icon="crown" title={t('limit.compare')} onPress={() => go('/plus')} testID="pack-compare" />
              </Group>
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}
