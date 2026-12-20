/**
 * Paket rozeti: paketin kart rengi üstünde damga şekli ve paketin adı. Kartın (şablonun) hangi
 * pakete ait olduğunu bir bakışta gösterir. Sahip olunmayan pakette küçük bir kilit durur.
 */
import { View } from 'react-native';

import { AppText, Icon } from '@/components/ui';
import type { ThemeId } from '@/core/types';
import { PACKS } from '@/data/packs';
import { useTranslation } from '@/i18n';
import { paletteFor, radius, s, spacing } from '@/theme';

import { Stamp } from './Stamp';

export function PackBadge({ pack, locked = false }: { pack: ThemeId; locked?: boolean }) {
  const { t } = useTranslation();
  const palette = paletteFor(pack);
  return (
    <View
      style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: s(5), paddingLeft: s(4), paddingRight: s(8), paddingVertical: s(3), borderRadius: radius.pill, backgroundColor: palette.card, borderWidth: 1, borderColor: `${palette.onCard}33` }}
      accessible
      accessibilityLabel={`${t('new.pack.label')}: ${t(`pack.${pack}.name`)}${locked ? `, ${t('new.pack.locked')}` : ''}`}
    >
      <Stamp shape={PACKS[pack].stamp} size={s(14)} state="full" fill={palette.stampFills?.[0] ?? palette.bg} ink={palette.onCard} />
      <AppText variant="label" color={palette.onCard} style={{ fontSize: s(11), lineHeight: s(14) }} numberOfLines={1}>
        {t(`pack.${pack}.name`)}
      </AppText>
      {locked ? <Icon name="lock" color={palette.onCard} size={11} /> : null}
    </View>
  );
}

/** Paket seçicideki tek düğme: rozetin büyüğü, seçiliyken çerçeveli. */
export function PackChip({ pack, selected, locked }: { pack: ThemeId; selected: boolean; locked: boolean }) {
  const { t } = useTranslation();
  const palette = paletteFor(pack);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingVertical: s(8),
        paddingHorizontal: s(12),
        borderRadius: radius.pill,
        backgroundColor: palette.bg,
        borderWidth: 2,
        borderColor: selected ? palette.primary : palette.line,
      }}
    >
      <View style={{ width: s(26), height: s(26), borderRadius: s(8), backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center' }}>
        <Stamp shape={PACKS[pack].stamp} size={s(17)} state="full" fill={palette.stampFills?.[0] ?? palette.bg} ink={palette.onCard} />
      </View>
      <AppText variant="label" color={palette.ink} numberOfLines={1}>
        {t(`pack.${pack}.name`)}
      </AppText>
      {locked ? <Icon name="lock" color={palette.muted} size={13} /> : null}
    </View>
  );
}
