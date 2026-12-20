/**
 * Üç basamağın yan yana karşılaştırması: Ücretsiz, Paketle, Plus. Satın alma yapılan ya da
 * satın almanın gerektiği her yerde aynı tablo durur ki kim neyi alınca ne olduğu tek bakışta
 * görünsün. Sayılar `core/limits`ten gelir; metin elle yazılmaz.
 */
import { View } from 'react-native';

import { AppText, Icon } from '@/components/ui';
import { FREE_LIMITS, type Entitlements } from '@/core/limits';
import { MAX_MEMBERS } from '@/core/types';
import { useTranslation } from '@/i18n';
import { radius, s, spacing, useTheme } from '@/theme';

export type PlanTier = 'free' | 'pack' | 'plus';

const TIERS: readonly PlanTier[] = ['free', 'pack', 'plus'];

export function tierOf(e: Pick<Entitlements, 'plus' | 'packs'>): PlanTier {
  return e.plus ? 'plus' : e.packs.length > 0 ? 'pack' : 'free';
}

/** Karşılaştırma tablosu. `current`, kullanıcının bulunduğu basamaktır ve sütunu vurgulanır. */
export function PlanCompare({ current }: { current: PlanTier }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const solo = t('plans.solo.limited', { n: FREE_LIMITS.soloCards });
  const rows: readonly { label: string; cells: readonly [string, string, string] }[] = [
    { label: t('plans.row.solo'), cells: [solo, solo, t('plans.unlimited')] },
    { label: t('plans.row.shared'), cells: [t('plans.shared.free', { n: FREE_LIMITS.sharedCards }), t('plans.shared.pack'), t('plans.unlimited')] },
    { label: t('plans.row.people'), cells: [t('plans.people.two'), t('plans.people.two'), t('plans.people.plus', { max: MAX_MEMBERS })] },
    { label: t('plans.row.looks'), cells: [t('plans.looks.free'), t('plans.looks.pack'), t('plans.looks.plus')] },
    { label: t('plans.row.ads'), cells: [t('plans.ads.banner'), t('plans.ads.banner'), t('plans.ads.none')] },
  ];
  const tint = (tier: PlanTier) => (tier === current ? colors.surfaceAlt : 'transparent');

  return (
    <View style={{ gap: spacing.sm }} testID="plan-compare">
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row' }}>
          {TIERS.map((tier) => (
            <View key={tier} style={{ flex: 1, paddingHorizontal: s(8), paddingTop: spacing.sm, paddingBottom: s(6), backgroundColor: tint(tier), gap: s(2) }}>
              <AppText variant="bodyBold" color={tier === current ? colors.primary : colors.ink}>
                {t(`plans.${tier}`)}
              </AppText>
              <AppText variant="label" color={colors.primary} style={{ textTransform: 'uppercase', fontSize: s(10), lineHeight: s(13), opacity: tier === current ? 1 : 0 }} accessibilityElementsHidden={tier !== current}>
                {t('plans.you')}
              </AppText>
            </View>
          ))}
        </View>
        {rows.map((row) => (
          <View key={row.label} style={{ borderTopWidth: 1, borderTopColor: colors.line }} accessible accessibilityLabel={`${row.label}. ${TIERS.map((tier, i) => `${t(`plans.${tier}`)}: ${row.cells[i]}`).join('. ')}`}>
            <View style={{ flexDirection: 'row' }}>
              {TIERS.map((tier, i) => (
                <View key={tier} style={{ flex: 1, paddingHorizontal: s(8), paddingTop: s(23), paddingBottom: s(8), backgroundColor: tint(tier) }}>
                  <AppText variant="caption" color={colors.ink}>
                    {row.cells[i]}
                  </AppText>
                </View>
              ))}
            </View>
            {/* Satır etiketi üç sütunun üstünde boydan boya durur; sütun vurgusu kesilmez. */}
            <AppText variant="label" color={colors.muted} style={{ position: 'absolute', left: s(8), right: s(8), top: s(6), textTransform: 'uppercase', fontSize: s(10), lineHeight: s(13) }} numberOfLines={1}>
              {row.label}
            </AppText>
          </View>
        ))}
      </View>
      <AppText variant="caption" color={colors.muted}>
        {t('plans.kinds')} {t('plans.join')}
      </AppText>
    </View>
  );
}

/** "Paket sana ne verir?": paket satın alınan her yerde, düğmenin hemen üstünde. */
export function PackGives() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lines = [
    { icon: 'check', text: t('packs.gives.look'), tone: colors.primary },
    { icon: 'check', text: `${t('packs.gives.shared')} ${t('packs.gives.sharedOnce')}`, tone: colors.primary },
    { icon: 'info', text: t('packs.gives.not'), tone: colors.muted },
  ] as const;
  return (
    <View style={{ gap: spacing.sm }} testID="pack-gives">
      {lines.map((line) => (
        <View key={line.text} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
          <Icon name={line.icon} color={line.tone} size={18} />
          <AppText variant="caption" color={colors.ink} style={{ flex: 1 }}>
            {line.text}
          </AppText>
        </View>
      ))}
    </View>
  );
}
