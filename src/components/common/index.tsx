/** Ekranların ortak küçük parçaları: satır, alan, anahtar, renk seçici, etiket. */
import type { ReactNode } from 'react';
import { Switch, TextInput, View, type TextInputProps } from 'react-native';

import { AppText, Icon, PressableScale, type IconName } from '@/components/ui';
import { fonts, HIT, MEMBER_COLORS, radius, readableOn, s, spacing, useTheme } from '@/theme';

/** Küçük büyük harfli mono etiket ("KART DOLUNCA ÖDÜL"). */
export function Label({ children, color }: { children: string; color?: string }) {
  const { colors } = useTheme();
  return (
    <AppText variant="label" color={color ?? colors.muted} style={{ textTransform: 'uppercase' }}>
      {children}
    </AppText>
  );
}

/** Bölüm başlığı ve altındaki çerçeveli grup. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {title ? <Label>{title}</Label> : null}
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm }}>{children}</View>
    </View>
  );
}

/** Ayar satırı: simge, başlık, alt satır ve sağda değer, ok ya da anahtar. */
export function Row({ icon, title, detail, value, onPress, right, danger, testID }: { icon?: IconName; title: string; detail?: string; value?: string; onPress?: () => void; right?: ReactNode; danger?: boolean; testID?: string }) {
  const { colors } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: HIT, paddingVertical: spacing.xs }}>
      {icon ? <Icon name={icon} color={danger ? colors.danger : colors.muted} size={20} /> : null}
      <View style={{ flex: 1 }}>
        <AppText variant="bodyBold" color={danger ? colors.danger : colors.ink}>
          {title}
        </AppText>
        {detail ? (
          <AppText variant="caption" color={colors.muted}>
            {detail}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="mono" color={colors.muted} numberOfLines={1} style={{ maxWidth: '45%' }}>
          {value}
        </AppText>
      ) : null}
      {right ?? (onPress ? <Icon name="chevron" color={colors.muted} size={18} /> : null)}
    </View>
  );
  if (!onPress) return body;
  return (
    <PressableScale onPress={onPress} accessibilityLabel={value ? `${title}, ${value}` : title} accessibilityHint={detail} testID={testID}>
      {body}
    </PressableScale>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.line }} />;
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (value: boolean) => void; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: HIT }}>
      <AppText variant="bodyBold" style={{ flex: 1 }} accessible={false} importantForAccessibility="no">
        {label}
      </AppText>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: colors.primary, false: colors.surfaceAlt }} thumbColor={value ? colors.onPrimary : colors.muted} ios_backgroundColor={colors.surfaceAlt} />
    </View>
  );
}

/** Metin alanı: etiketli, tema renklerinde. */
export function Field({ label, mono, ...rest }: TextInputProps & { label?: string; mono?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: s(6) }}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        maxFontSizeMultiplier={1.3}
        accessibilityLabel={label}
        {...rest}
        style={[
          { minHeight: HIT, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, color: colors.ink, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontFamily: mono ? fonts.monoBold : fonts.body, fontSize: s(mono ? 22 : 16), letterSpacing: mono ? 4 : 0 },
          rest.style,
        ]}
      />
    </View>
  );
}

/** Renk seçici: dairelerden biri seçilir; seçili olanın ortasında işaret vardır (renk dışında da ayırt edilir). */
export function ColorPicker({ value, onChange, colors: options = MEMBER_COLORS, label }: { value: string; onChange: (color: string) => void; colors?: readonly string[]; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: s(6) }}>
      <Label>{label}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }} accessibilityRole="radiogroup">
        {options.map((color, index) => {
          const selected = color.toLowerCase() === value.toLowerCase();
          return (
            <PressableScale key={color} onPress={() => onChange(color)} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={`${label} ${index + 1}`}>
              <View style={{ width: HIT - s(4), height: HIT - s(4), borderRadius: HIT, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderWidth: selected ? 3 : 1, borderColor: selected ? colors.ink : colors.line }}>
                {selected ? <Icon name="check" color={readableOn(color)} size={18} /> : null}
              </View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

/** Küçük etiket hapı ("DEMO", "BİRLİKTE"). */
export function Tag({ text, color, filled }: { text: string; color?: string; filled?: boolean }) {
  const { colors } = useTheme();
  const tone = color ?? colors.muted;
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: s(8), paddingVertical: s(3), borderRadius: radius.pill, borderWidth: 1, borderColor: tone, backgroundColor: filled ? tone : 'transparent' }}>
      <AppText variant="label" color={filled ? readableOn(tone) : tone} style={{ textTransform: 'uppercase', fontSize: s(10), lineHeight: s(13) }}>
        {text}
      </AppText>
    </View>
  );
}

/** Üyenin baş harfi, kendi renginde daire içinde. */
export function Avatar({ name, color, size = 28 }: { name: string; color: string; size?: number }) {
  const px = s(size);
  return (
    <View style={{ width: px, height: px, borderRadius: px, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={name}>
      <AppText variant="label" color={readableOn(color)} style={{ fontSize: px * 0.42, lineHeight: px * 0.56, letterSpacing: 0 }}>
        {initialOf(name)}
      </AppText>
    </View>
  );
}

export function initialOf(name: string): string {
  return (name.trim()[0] ?? '?').toLocaleUpperCase();
}

/** Bilgi ya da uyarı kutusu. */
export function Notice({ text, icon = 'info', tone }: { text: string; icon?: IconName; tone?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: tone ?? colors.line, alignItems: 'flex-start' }}>
      <Icon name={icon} color={tone ?? colors.muted} size={18} />
      <AppText variant="caption" color={colors.ink} style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

/** Kısa adım göstergesi ("1 Kart · 2 Giriş · 3 Davet"): ortak kart gönderilirken nerede olunduğunu söyler. */
export function Steps({ labels, current }: { labels: readonly string[]; current: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }} accessible accessibilityLabel={`${current + 1}/${labels.length}: ${labels[current] ?? ''}`}>
      {labels.map((label, index) => {
        const done = index < current;
        const active = index === current;
        const tone = done || active ? colors.primary : colors.line;
        return (
          <View key={label} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <View style={{ width: s(22), height: s(22), borderRadius: s(22), alignItems: 'center', justifyContent: 'center', backgroundColor: done || active ? tone : 'transparent', borderWidth: 1.5, borderColor: tone }}>
              {done ? (
                <Icon name="check" color={colors.onPrimary} size={13} weight={3} />
              ) : (
                <AppText maxFontSizeMultiplier={1} color={active ? colors.onPrimary : colors.muted} style={{ fontFamily: fonts.monoBold, fontSize: s(11), lineHeight: s(14) }}>
                  {index + 1}
                </AppText>
              )}
            </View>
            <AppText variant="caption" color={active ? colors.ink : colors.muted} numberOfLines={1} style={{ flexShrink: 1, fontFamily: active ? fonts.bold : fonts.body }}>
              {label}
            </AppText>
            {index < labels.length - 1 ? <View style={{ flex: 1, minWidth: s(6), height: 1.5, backgroundColor: done ? colors.primary : colors.line }} /> : null}
          </View>
        );
      })}
    </View>
  );
}
