/**
 * Uzun basıp sürükleyerek sıralanan liste (Kartlarım). Öğeye uzun basınca öğe hafifçe kalkar,
 * parmakla yukarı aşağı taşınır; diğer öğeler yer açar. Parmak ekranın üst ya da alt kenarına
 * yaklaşınca sayfa kendiliğinden kayar (taşınan öğe parmağın altında kalır). Bırakınca yeni sıra
 * `onReorder` ile bildirilir. Kısa dokunuş öğenin kendi davranışına kalır (kart açılır).
 *
 * Kalkan öğenin üstte görünmesi için dönüşüm ve `zIndex` en dıştaki kaba verilir: hareket
 * algılayıcı (RNGH v3) her öğeyi kendi yerel görünümüne sarar, iç görünümdeki `zIndex`
 * kardeşler arasında işe yaramaz (öğe alttaki kartların arkasında kalıyordu).
 *
 * Liste sanal değildir: kart sayısı azdır, hepsi ölçülür.
 */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { scrollTo, useAnimatedStyle, useFrameCallback, useSharedValue, withSpring, withTiming, type AnimatedRef, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { dropIndex, edgeSpeed, moveItem } from '@/core/order';
import { haptics } from '@/services/haptics';

const LIFT_MS = 320;

/** Sayfanın kaydırma görünümü: kenarda kendiliğinden kaydırmak için. */
export interface SortableScroll {
  // scrollTo her kaydırılabilir bileşenle çalışır.
  ref: AnimatedRef<any>;
  /** Anlık kaydırma konumu (`useScrollOffset`). */
  offset: SharedValue<number>;
  /** Kaydırılabilecek en büyük konum (içerik − görünüm yüksekliği). */
  max: Readonly<Pick<SharedValue<number>, 'get'>>;
}

interface SortableListProps<T> {
  data: readonly T[];
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  gap: number;
  /** Yeni sıra (anahtarlar). Yalnızca sıra değiştiyse çağrılır. */
  onReorder: (keys: string[]) => void;
  /** Sürükleme başladı / bitti (ör. elle kaydırmayı kapatmak için). */
  onDragChange?: (dragging: boolean) => void;
  scroll?: SortableScroll;
}

interface DragState {
  heights: SharedValue<number[]>;
  active: SharedValue<number>;
  target: SharedValue<number>;
  /** Parmağın hareketi (dokunuşun başından beri). */
  moved: SharedValue<number>;
  /** Sürükleme boyunca sayfanın kendiliğinden kaydığı miktar. */
  scrolled: SharedValue<number>;
  /** Kalkan öğenin kaydırması: parmak + sayfa kayması. */
  dy: SharedValue<number>;
  fingerY: SharedValue<number>;
  startOffset: SharedValue<number>;
}

export function SortableList<T>({ data, keyOf, renderItem, gap, onReorder, onDragChange, scroll }: SortableListProps<T>) {
  const heights = useSharedValue<number[]>(data.map(() => 0));
  const active = useSharedValue(-1);
  const target = useSharedValue(-1);
  const moved = useSharedValue(0);
  const scrolled = useSharedValue(0);
  const dy = useSharedValue(0);
  const fingerY = useSharedValue(0);
  const startOffset = useSharedValue(0);
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const top = insets.top;
  const bottom = windowHeight - insets.bottom;
  const keys = data.map(keyOf);
  const keysRef = useRef(keys);
  useLayoutEffect(() => {
    keysRef.current = keys;
  });

  // Sıra değişince (bırakma sonrası yeniden çizim) sürükleme durumu sıfırlanır.
  const signature = keys.join('|');
  useEffect(() => {
    active.set(-1);
    target.set(-1);
    moved.set(0);
    scrolled.set(0);
    dy.set(0);
  }, [signature, active, target, moved, scrolled, dy]);

  // Kenarda kendiliğinden kaydırma: her karede, parmak kenar bölgesindeyse.
  const scrollRef = scroll?.ref;
  const maxScroll = scroll?.max;
  const autoScroll = useFrameCallback(() => {
    'worklet';
    const index = active.get();
    if (index < 0 || !scrollRef || !maxScroll) return;
    const speed = edgeSpeed(fingerY.get(), top, bottom);
    if (speed === 0) return;
    const from = startOffset.get() + scrolled.get();
    const to = Math.max(0, Math.min(maxScroll.get(), from + speed));
    if (to === from) return;
    scrollTo(scrollRef, 0, to, false);
    scrolled.set(to - startOffset.get());
    dy.set(moved.get() + scrolled.get());
    const next = dropIndex(heights.get(), gap, index, dy.get());
    if (next !== target.get()) {
      target.set(next);
      scheduleOnRN(haptics.select);
    }
  }, false);

  const measure = (index: number, height: number) => {
    const next = [...heights.get()];
    while (next.length < keysRef.current.length) next.push(0);
    next.length = keysRef.current.length;
    if (next[index] === height) return;
    next[index] = height;
    heights.set(next);
  };

  const lifted = () => {
    haptics.bump();
    autoScroll.setActive(true);
    onDragChange?.(true);
  };
  const dropped = (from: number, to: number) => {
    autoScroll.setActive(false);
    onDragChange?.(false);
    if (from < 0 || to < 0 || from === to) {
      active.set(-1);
      target.set(-1);
      moved.set(0);
      scrolled.set(0);
      dy.set(0);
      return;
    }
    haptics.tap();
    onReorder(moveItem(keysRef.current, from, to));
  };

  const drag: DragState = { heights, active, target, moved, scrolled, dy, fingerY, startOffset };

  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center', gap }}>
      {data.map((item, index) => (
        <SortableItem key={keyOf(item)} index={index} gap={gap} drag={drag} offset={scroll?.offset} onMeasure={measure} onLift={lifted} onDrop={dropped}>
          {renderItem(item)}
        </SortableItem>
      ))}
    </View>
  );
}

function SortableItem({
  index,
  gap,
  drag,
  offset,
  onMeasure,
  onLift,
  onDrop,
  children,
}: {
  index: number;
  gap: number;
  drag: DragState;
  offset: SharedValue<number> | undefined;
  onMeasure: (index: number, height: number) => void;
  onLift: () => void;
  onDrop: (from: number, to: number) => void;
  children: ReactNode;
}) {
  const { heights, active, target, moved, scrolled, dy, fingerY, startOffset } = drag;
  const pan = usePanGesture({
    activateAfterLongPress: LIFT_MS,
    onActivate: (event) => {
      'worklet';
      active.set(index);
      target.set(index);
      moved.set(0);
      scrolled.set(0);
      dy.set(0);
      fingerY.set(event.absoluteY);
      startOffset.set(offset ? offset.get() : 0);
      scheduleOnRN(onLift);
    },
    onUpdate: (event) => {
      'worklet';
      if (active.get() !== index) return;
      fingerY.set(event.absoluteY);
      moved.set(event.translationY);
      dy.set(event.translationY + scrolled.get());
      const next = dropIndex(heights.get(), gap, index, dy.get());
      if (next !== target.get()) {
        target.set(next);
        scheduleOnRN(haptics.select);
      }
    },
    onDeactivate: () => {
      'worklet';
      if (active.get() !== index) return;
      const to = target.get();
      // Bırakılan öğe yeni yerine kayar, sonra sıra kaydedilir.
      let place = 0;
      const list = heights.get();
      if (to > index) for (let i = index + 1; i <= to; i++) place += (list[i] ?? 0) + gap;
      if (to < index) for (let i = to; i < index; i++) place -= (list[i] ?? 0) + gap;
      dy.set(
        withTiming(place, { duration: 140 }, () => {
          scheduleOnRN(onDrop, index, to);
        }),
      );
    },
  });

  const style = useAnimatedStyle(() => {
    const dragging = active.get();
    if (dragging === index) {
      return { zIndex: 10, transform: [{ translateY: dy.get() }, { scale: withSpring(1.03) }], shadowOpacity: withTiming(0.35) };
    }
    let shift = 0;
    if (dragging >= 0) {
      const room = (heights.get()[dragging] ?? 0) + gap;
      const to = target.get();
      if (dragging < index && index <= to) shift = -room;
      else if (to <= index && index < dragging) shift = room;
    }
    return { zIndex: 0, transform: [{ translateY: dragging >= 0 ? withTiming(shift, { duration: 160 }) : 0 }, { scale: 1 }], shadowOpacity: 0 };
  });

  return (
    <Animated.View onLayout={(e: LayoutChangeEvent) => onMeasure(index, e.nativeEvent.layout.height)} style={[{ shadowColor: '#000', shadowRadius: 18, shadowOffset: { width: 0, height: 10 } }, style]}>
      <GestureDetector gesture={pan}>
        <View collapsable={false}>{children}</View>
      </GestureDetector>
    </Animated.View>
  );
}
