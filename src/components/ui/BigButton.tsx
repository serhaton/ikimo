/** Ana düğme: kalın, altı gölgeli (basılabilir his). `tone` ile ikincil ve sade biçimler. */
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { HIT, radius, s, shade, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

export interface BigButtonProps {
  label: string;
  /** Küçük alt satır (ör. fiyat). */
  sublabel?: string;
  onPress?: () => void;
  icon?: IconName;
  tone?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  right?: ReactNode;
  accessibilityHint?: string;
  testID?: string;
}

export function BigButton({ label, sublabel, onPress, icon, tone = 'primary', disabled, busy, compact, style, right, accessibilityHint, testID }: BigButtonProps) {
  const { colors } = useTheme();
  const palette =
    tone === 'primary'
      ? { bg: colors.primary, edge: colors.primaryShadow, fg: colors.onPrimary }
      : tone === 'danger'
        ? { bg: colors.danger, edge: shade(colors.danger), fg: '#141416' }
        : tone === 'secondary'
          ? { bg: colors.surface, edge: colors.line, fg: colors.ink }
          : { bg: 'transparent', edge: 'transparent', fg: colors.muted };
  const off = disabled || busy;
  return (
    <PressableScale onPress={onPress} disabled={off} accessibilityLabel={sublabel ? `${label}. ${sublabel}` : label} accessibilityHint={accessibilityHint} testID={testID} style={[{ opacity: disabled ? 0.5 : 1 }, style]}>
      <View style={[styles.edge, { backgroundColor: palette.edge, borderRadius: radius.md }]}>
        <View
          style={[
            styles.face,
            { backgroundColor: palette.bg, borderRadius: radius.md, minHeight: compact ? HIT : s(54), marginBottom: tone === 'ghost' ? 0 : s(4) },
            tone === 'secondary' && { borderWidth: 1, borderColor: colors.line },
          ]}
        >
          {busy ? <ActivityIndicator color={palette.fg} /> : icon ? <Icon name={icon} color={palette.fg} size={compact ? 20 : 24} /> : null}
          <View style={styles.labels}>
            <AppText variant={compact ? 'label' : 'button'} color={palette.fg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} center>
              {label}
            </AppText>
            {sublabel ? (
              <AppText variant="caption" color={palette.fg} style={{ opacity: 0.9 }} numberOfLines={2} center>
                {sublabel}
              </AppText>
            ) : null}
          </View>
          {right}
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  edge: {},
  face: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  labels: { flexShrink: 1, alignItems: 'center' },
});
