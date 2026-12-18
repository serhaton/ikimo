/**
 * Pencere: karartılmış zemin üstünde ortalanmış (ya da alta yaslı) kart.
 * Ekranın `overlay` yuvasına konur; ekranın tamamını kaplar.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, Keyframe, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, s, spacing, useTheme } from '@/theme';

/** Kart sakin gelir: hafifçe büyüyerek belirir, yaylanmaz (göz yormasın). */
const CardIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.94 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(200);

/** Klavyenin kapladığı yükseklik (iOS). Android'de pencere kendiliğinden küçülür; orada 0 döner. */
function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillShow', (event) => setHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardWillHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

export function Sheet({
  children,
  onDismiss,
  position = 'center',
  dim = true,
  testID,
}: {
  children: ReactNode;
  /** Zemine dokununca kapanır (verilmezse kapanmaz). */
  onDismiss?: () => void;
  position?: 'center' | 'bottom';
  /** Zemin kararsın mı? Kapalıyken arkadaki kart görünür kalır. */
  dim?: boolean;
  testID?: string;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [tooTall, setTooTall] = useState(false);
  // "Hareketi azalt" açıkken giriş animasyonu hiç takılmaz (görünüm doğrudan yerinde çizilir).
  const reduced = useReducedMotion();
  // Pencerede yazı alanı varsa (ad sorma, not) klavye açılınca pencere klavyenin üstünde kalır.
  const keyboard = useKeyboardHeight();
  // Kartın kullanabileceği yükseklik (üst ve alt boşluklar düşülmüş).
  const room = height - keyboard - insets.top - spacing.md - Math.max(insets.bottom, spacing.md) - spacing.sm;
  return (
    <Animated.View entering={reduced ? undefined : FadeIn.duration(160)} exiting={reduced ? undefined : FadeOut.duration(140)} style={[StyleSheet.absoluteFill, styles.root, position === 'bottom' && { justifyContent: 'flex-end' }, keyboard > 0 && { paddingBottom: keyboard - insets.bottom }]} testID={testID}>
      <Pressable
        style={[StyleSheet.absoluteFill, { backgroundColor: dim ? colors.scrim : 'rgba(0,0,0,0.12)' }]}
        onPress={onDismiss}
        accessible={false}
        importantForAccessibility="no"
      />
      <Animated.View
        entering={reduced ? undefined : CardIn}
        accessibilityViewIsModal
        style={[
          styles.card,
          { backgroundColor: colors.surface, marginTop: insets.top + spacing.md, marginBottom: Math.max(insets.bottom, spacing.md) + spacing.sm },
          { borderWidth: 1, borderColor: colors.line },
        ]}
      >
        {/*
          İçerik sığıyorsa düz görünüm: iOS 26+ kaydırma görünümlerine kendiliğinden
          "kenar efekti" (üstten bulanıklık) uyguluyor ve kart bulanık çıkıyordu.
          Yalnızca içerik ekrana sığmadığında kaydırılır.
        */}
        {tooTall ? (
          <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
        ) : (
          <View style={styles.body} onLayout={(event) => event.nativeEvent.layout.height > room && setTooTall(true)}>
            {children}
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { justifyContent: 'center', alignItems: 'center', zIndex: 50, elevation: 50 },
  card: { width: '90%', maxWidth: s(440), borderRadius: radius.lg, flexShrink: 1, overflow: 'hidden' },
  body: { padding: spacing.lg, gap: spacing.md },
});
