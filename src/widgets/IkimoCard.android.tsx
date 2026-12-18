/**
 * Ana ekran widget'ı (Android). Android'de seçim yapılandırması ve zaman çizelgesi yoktur:
 * sabitlenen kartı (yoksa ilk kartı) uygulamanın yazdığı son özetle gösterir.
 * Aynı kural geçerli: gövdenin dışındaki hiçbir sabite ya da yardımcıya başvurulmaz.
 */
import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, fillMaxWidth, height, paddingAll, weight } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { WidgetProps } from './summary';

function IkimoCard(props: WidgetProps) {
  'widget';
  const cards = props?.cards ?? [];
  const card = cards.find((c) => c.id === props.pinnedId) ?? cards[0];

  if (!card) {
    return (
      <Column modifiers={[fillMaxSize(), background('#141416'), paddingAll(16)]}>
        <Text color="#FFFFFF" maxLines={2} style={{ fontSize: 16, fontWeight: 'bold' }}>
          {props?.emptyTitle ?? 'Ikimo'}
        </Text>
        <Spacer modifiers={[height(4)]} />
        <Text color="#C9C9CF" maxLines={3} style={{ fontSize: 12 }}>
          {props?.emptyBody ?? ''}
        </Text>
      </Column>
    );
  }

  const glyphs = {
    hole: ['●', '◐', '○'],
    bolt: ['●', '◐', '○'],
    star: ['★', '✬', '☆'],
    heart: ['♥', '♥', '♡'],
    crescent: ['●', '◐', '○'],
    egg: ['⬮', '⬮', '⬯'],
  } as const;
  const [full, half, empty] = glyphs[card.stamp] ?? glyphs.hole;
  const slots = card.slots ?? [];
  const rowCount = Math.max(1, Math.ceil(slots.length / 10));
  const perRow = Math.ceil(slots.length / rowCount) || 1;
  const rows: string[][] = [];
  for (let i = 0; i < slots.length; i += perRow) rows.push(slots.slice(i, i + perRow));
  const iftarAt = card.theme === 'ramadan' && props.iftar ? props.iftar.times[0] : undefined;

  return (
    <Column modifiers={[fillMaxSize(), background(card.card), paddingAll(14)]}>
      <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
        <Text color={card.onCard} maxLines={1} overflow="ellipsis" style={{ fontSize: 16, fontWeight: 'bold' }} modifiers={[weight(1)]}>
          {card.title}
        </Text>
        <Text color={card.onCard} maxLines={1} style={{ fontSize: 18, fontWeight: 'bold' }}>{`${card.done}/${card.total}`}</Text>
      </Row>
      <Spacer modifiers={[height(6)]} />
      {rows.map((row, r) => (
        <Row key={r} horizontalArrangement={{ spacedBy: 3 }}>
          {row.map((state, i) => (
            <Text key={i} color={state === 'empty' ? card.onCard : card.accent} maxLines={1} style={{ fontSize: rowCount > 2 ? 13 : 16 }}>
              {state === 'full' ? full : state === 'half' ? half : empty}
            </Text>
          ))}
        </Row>
      ))}
      <Spacer modifiers={[height(6)]} />
      <Text color={card.onCard} maxLines={1} overflow="ellipsis" style={{ fontSize: 12 }}>
        {card.line}
      </Text>
      {iftarAt && props.iftar && iftarAt.clock ? (
        <Text color={card.accent} maxLines={1} overflow="ellipsis" style={{ fontSize: 12, fontWeight: 'bold' }}>{`${props.iftar.label} · ${props.iftar.place} · ${iftarAt.clock}`}</Text>
      ) : null}
    </Column>
  );
}

export default createWidget<WidgetProps>('IkimoCard', IkimoCard, { cards: [], emptyTitle: 'Ikimo', emptyBody: '' } as unknown as WidgetProps);
