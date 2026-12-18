/**
 * Kilit ekranı widget'ı (yalnızca iOS; yuvarlak ve dikdörtgen).
 * Seçim yapılandırması yoktur: sabitlenen kartı, o yoksa ilk kartı gösterir.
 * Kilit ekranı tek renk çizer; tema renkleri burada kullanılmaz.
 */
import { Gauge, HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, gaugeStyle, lineLimit, minimumScaleFactor, monospacedDigit, opacity, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { WidgetProps } from './summary';

function IkimoLock(props: WidgetProps, env: WidgetEnvironment) {
  'widget';
  const cards = props?.cards ?? [];
  const card = cards.find((c) => c.id === props.pinnedId) ?? cards[0];
  const circular = env.widgetFamily === 'accessoryCircular';
  const root = [containerBackground('clear', 'widget'), widgetURL(card ? `ikimo://card/${card.id}` : 'ikimo://')];

  if (circular) {
    return (
      <Gauge
        value={card ? card.done : 0}
        min={0}
        max={card ? Math.max(1, card.total) : 1}
        currentValueLabel={<Text modifiers={[monospacedDigit(), minimumScaleFactor(0.5), lineLimit(1)]}>{card ? `${card.done}/${card.total}` : '–'}</Text>}
        modifiers={[gaugeStyle('circularCapacity'), ...root]}
      />
    );
  }

  if (!card) {
    return (
      <VStack alignment="leading" spacing={1} modifiers={root}>
        <Text modifiers={[font({ size: 14, weight: 'bold' }), lineLimit(1)]}>{props?.emptyTitle ?? 'Ikimo'}</Text>
        <Text modifiers={[font({ size: 12 }), opacity(0.8), lineLimit(2)]}>{props?.emptyBody ?? ''}</Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={1} modifiers={root}>
      <HStack spacing={6}>
        <Text modifiers={[font({ size: 14, weight: 'bold' }), lineLimit(1)]}>{card.title}</Text>
        <Spacer minLength={2} />
        <Text modifiers={[font({ size: 14, weight: 'bold' }), monospacedDigit(), lineLimit(1)]}>{`${card.done}/${card.total}`}</Text>
      </HStack>
      <Text modifiers={[font({ size: 12 }), opacity(0.85), lineLimit(2), minimumScaleFactor(0.8)]}>{card.line}</Text>
    </VStack>
  );
}

export default createWidget<WidgetProps>('IkimoLock', IkimoLock, { cards: [], emptyTitle: 'Ikimo', emptyBody: '' } as unknown as WidgetProps);
