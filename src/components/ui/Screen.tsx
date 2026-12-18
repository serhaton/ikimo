/**
 * Her ekranın dış kabı: zemin, güvenli alan boşlukları, tablette ortalanmış içerik.
 * `palette` verilirse ekran o paketin (temanın) renklerine bürünür. `overlay` (pencereler)
 * içerik sütununun dışında, ekranın tamamını kaplayacak biçimde çizilir.
 */
import { StatusBar } from 'expo-status-bar';
import { useMemo, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isTablet, palettes, s, spacing, ThemeProvider, type Palette } from '@/theme';

export function Screen({
  children,
  overlay,
  footer,
  style,
  palette = palettes.classic,
  scroll = false,
  narrow = true,
}: {
  children: ReactNode;
  overlay?: ReactNode;
  /** Güvenli alanın hemen üstünde, tam genişlikte (reklam bandı ya da sabit düğme). */
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  palette?: Palette;
  /** İçerik ekrana sığmayabilir: kaydırılır. */
  scroll?: boolean;
  /** Tablette okunacak içerik için dar sütun. */
  narrow?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const theme = useMemo(() => ({ colors: palette }), [palette]);
  const column = [styles.content, isTablet && { maxWidth: narrow ? s(620) : s(820) }];
  const top = insets.top + spacing.sm;
  const bottom = footer ? spacing.sm : Math.max(insets.bottom, spacing.md);
  return (
    <ThemeProvider value={theme}>
      <StatusBar style={palette.light ? 'dark' : 'light'} />
      {/*
        Klavye: kaydırılan ekranlarda iOS kaydırma görünümü kendi alt boşluğunu klavyeye göre ayarlar ve
        yazılan alanı görünür yere kaydırır (`automaticallyAdjustKeyboardInsets`). Orada ayrıca boşluk
        eklenmez, yoksa iki kez itilir. Kaydırılmayan ekranlarda içerik klavye kadar yukarı alınır.
      */}
      <KeyboardAvoidingView style={[styles.root, { backgroundColor: palette.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined} enabled={!scroll}>
        {scroll ? (
          <ScrollView
            style={styles.root}
            contentContainerStyle={[column, { flex: undefined, paddingTop: top, paddingBottom: bottom + spacing.lg }, style]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[column, { paddingTop: top, paddingBottom: bottom }, style]}>{children}</View>
        )}
        {footer ? <View style={{ paddingBottom: Math.max(insets.bottom, spacing.sm), paddingHorizontal: spacing.md, alignItems: 'center' }}>{footer}</View> : null}
        {overlay}
      </KeyboardAvoidingView>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, width: '100%', alignSelf: 'center', paddingHorizontal: spacing.md },
});
