/**
 * Ana ekran widget'ı (iOS; küçük ve orta boy).
 *
 * expo-widgets kuralı: bileşen ayrı bir JS ortamında tek başına çalışır. Bu yüzden gövdenin
 * dışındaki hiçbir sabite ya da yardımcıya başvurmaz; her şey işlevin içinde tanımlanır,
 * metinler ve renkler `props` ile gelir (bkz. `summary.ts`).
 */
import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, lineLimit, minimumScaleFactor, monospacedDigit, multilineTextAlignment, opacity, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { WidgetProps } from './summary';

type Config = { card: string };

function IkimoCard(props: WidgetProps, env: WidgetEnvironment<Config>) {
  'widget';
  const cards = props?.cards ?? [];
  const chosen = env.configuration?.card;
  const card = cards.find((c) => c.id === chosen) ?? cards.find((c) => c.id === props.pinnedId) ?? cards[0];
  const small = env.widgetFamily === 'systemSmall';

  if (!card) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={[containerBackground('#141416', 'widget'), widgetURL('ikimo://')]}>
        <Text modifiers={[font({ size: 16, weight: 'bold', design: 'rounded' }), foregroundStyle('#FFFFFF'), lineLimit(2)]}>{props?.emptyTitle ?? 'Ikimo'}</Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle('#FFFFFF'), opacity(0.7), lineLimit(3)]}>{props?.emptyBody ?? ''}</Text>
      </VStack>
    );
  }

  const symbols = {
    hole: ['circle.fill', 'circle.lefthalf.filled', 'circle'],
    bolt: ['bolt.fill', 'bolt.fill', 'bolt'],
    star: ['star.fill', 'star.leadinghalf.filled', 'star'],
    heart: ['heart.fill', 'heart.fill', 'heart'],
    crescent: ['moon.fill', 'moon.fill', 'moon'],
    egg: ['oval.portrait.fill', 'oval.portrait.lefthalf.filled', 'oval.portrait'],
  } as const;
  const [full, half, empty] = symbols[card.stamp] ?? symbols.hole;
  // Yarım simgesi olmayan biçimlerde yarım damga, dolu simgenin soluk hâlidir.
  const halfFaded = half === full;
  const stamp = (state: string, key: number, size: number) => (
    <Image
      key={key}
      systemName={state === 'full' ? full : state === 'half' ? half : empty}
      size={size}
      color={state === 'empty' ? card.onCard : card.accent}
      modifiers={[opacity(state === 'empty' ? 0.35 : state === 'half' && halfFaded ? 0.55 : 1)]}
    />
  );

  const now = env.date ? new Date(env.date).getTime() : Date.now();
  const iftarAt = card.theme === 'ramadan' && props.iftar ? props.iftar.times.find((t) => t.at > now) : undefined;
  const newYearAt = card.theme === 'newyear' && props.newYear && props.newYear.at > now ? props.newYear.at : undefined;
  const seasonAt = iftarAt?.at ?? newYearAt;
  const seasonText = iftarAt && props.iftar ? `${props.iftar.label} · ${props.iftar.place}${iftarAt.clock ? ` · ${iftarAt.clock}` : ''}` : newYearAt && props.newYear ? props.newYear.label : '';
  const season = seasonAt ? (
    <HStack spacing={4}>
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(card.onCard), lineLimit(1), minimumScaleFactor(0.7)]}>{seasonText}</Text>
      <Text
        date={new Date(seasonAt)}
        dateStyle={seasonAt - now < 24 * 3600 * 1000 ? 'timer' : 'relative'}
        modifiers={[font({ size: 11, weight: 'bold' }), monospacedDigit(), foregroundStyle(card.accent), lineLimit(1), multilineTextAlignment('trailing')]}
      />
    </HStack>
  ) : null;

  const root = [containerBackground(card.card, 'widget'), widgetURL(`ikimo://card/${card.id}`)];
  const count = (
    <HStack alignment="lastTextBaseline" spacing={1}>
      <Text modifiers={[font({ size: small ? 38 : 24, weight: 'heavy', design: 'rounded' }), monospacedDigit(), foregroundStyle(card.onCard), lineLimit(1), minimumScaleFactor(0.6)]}>{String(card.done)}</Text>
      <Text modifiers={[font({ size: small ? 16 : 13, weight: 'semibold', design: 'rounded' }), monospacedDigit(), foregroundStyle(card.onCard), opacity(0.7), lineLimit(1)]}>{`/${card.total}`}</Text>
    </HStack>
  );

  if (small) {
    return (
      <VStack alignment="leading" spacing={2} modifiers={root}>
        <HStack spacing={4}>
          <Text modifiers={[font({ size: 13, weight: 'bold', design: 'rounded' }), foregroundStyle(card.onCard), lineLimit(1)]}>{card.title}</Text>
          <Spacer minLength={0} />
        </HStack>
        <Spacer minLength={0} />
        {count}
        <HStack spacing={4}>
          {stamp(card.left === 0 ? 'full' : 'empty', 0, 12)}
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), monospacedDigit(), foregroundStyle(card.onCard), lineLimit(1)]}>{String(card.left)}</Text>
          <Spacer minLength={0} />
        </HStack>
        {season ?? <Text modifiers={[font({ size: 11 }), foregroundStyle(card.onCard), opacity(0.8), lineLimit(2), minimumScaleFactor(0.8)]}>{card.line}</Text>}
      </VStack>
    );
  }

  const slots = card.slots ?? [];
  const rowCount = Math.max(1, Math.ceil(slots.length / 10));
  const perRow = Math.ceil(slots.length / rowCount) || 1;
  const rows: string[][] = [];
  for (let i = 0; i < slots.length; i += perRow) rows.push(slots.slice(i, i + perRow));
  const size = rowCount > 2 ? 12 : rowCount > 1 ? 14 : 16;

  return (
    <VStack alignment="leading" spacing={6} modifiers={root}>
      <HStack alignment="firstTextBaseline" spacing={8}>
        <Text modifiers={[font({ size: 16, weight: 'bold', design: 'rounded' }), foregroundStyle(card.onCard), lineLimit(1)]}>{card.title}</Text>
        <Spacer minLength={4} />
        {count}
      </HStack>
      <VStack alignment="leading" spacing={4}>
        {rows.map((row, r) => (
          <HStack key={r} spacing={4}>
            {row.map((state, i) => stamp(state, i, size))}
          </HStack>
        ))}
      </VStack>
      <Spacer minLength={0} />
      <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(card.onCard), opacity(0.85), lineLimit(1), minimumScaleFactor(0.8)]}>{card.line}</Text>
      {season}
      {iftarAt && props.iftar && rowCount < 3 ? <Text modifiers={[font({ size: 9 }), foregroundStyle(card.onCard), opacity(0.6), lineLimit(1)]}>{props.iftar.verify}</Text> : null}
    </VStack>
  );
}

export default createWidget<WidgetProps, Config>('IkimoCard', IkimoCard, { cards: [], emptyTitle: 'Ikimo', emptyBody: '' } as unknown as WidgetProps);
