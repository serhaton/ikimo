/**
 * Bir iş (liste, haftalık kart ya da bingo karesi): başlığı, türü, kimin yaptığı ve not.
 * Yeni iş eklemek de bu ekrandan yapılır (sıra numarası işlerin sayısına eşitse).
 */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, Field, Group, Notice } from '@/components/common';
import { AppText, BigButton, goBack, Header, Screen, Segmented } from '@/components/ui';
import { canPunch, memberSlotFilled, visibleTitle } from '@/core/completion';
import { notStarted, startDay } from '@/core/start';
import { BINGO_FREE_SLOT, MAX_SLOTS, MIN_SLOTS, type CardBundle, type ItemKind } from '@/core/types';
import { localDayKey } from '@/core/weekly';
import { useTranslation } from '@/i18n';
import { removeItem, saveItem, setNote, updateCard } from '@/store/cards';
import { confirm } from '@/store/prompt';
import { paletteFor, spacing, useTheme } from '@/theme';

import { formatDay, periodOf, tapSlot, useShownCard } from './actions';

export function ItemScreen() {
  const { id, slot: slotParam } = useLocalSearchParams<{ id: string; slot: string }>();
  const slot = Number(slotParam);
  const { t, language } = useTranslation();
  const { bundle, me } = useShownCard(id);
  const item = bundle?.items.find((i) => i.position === slot);
  const shown = bundle ? visibleTitle(bundle, slot, me) : null;
  const [title, setTitle] = useState(shown ?? '');
  const [kind, setKind] = useState<ItemKind>(item?.kind ?? 'together');
  const period = bundle ? periodOf(bundle) : '';
  const myPunch = bundle?.punches.find((p) => p.slot === slot && p.userId === me && p.period === period);
  const [note, setNoteText] = useState(myPunch?.note ?? '');
  const [busy, setBusy] = useState(false);

  // Bingonun ortası iş değildir: bedava karedir, yalnızca üstündeki kısa yazı değişir.
  if (bundle && bundle.card.kind === 'bingo' && slot === BINGO_FREE_SLOT) return <CenterSquare bundle={bundle} me={me} />;

  if (!bundle || !Number.isInteger(slot) || slot < 0) {
    return (
      <Screen>
        <Header title="" />
        <AppText variant="heading" center>
          {t('card.missing')}
        </AppText>
      </Screen>
    );
  }

  const { card, members } = bundle;
  const palette = paletteFor(card.theme, card.color);
  const isNew = !item;
  const hidden = !!item && item.kind === 'secret' && shown === null;
  const canEdit = !hidden && !card.archived && (isNew || card.ownerId === me || item.authorId === me);
  const pair = card.rule === 'pair';
  const listed = card.kind === 'list' || card.kind === 'weekly';
  const dirty = canEdit && (title.trim() !== (shown ?? '') || kind !== (item?.kind ?? 'together'));
  const locked = notStarted(card, localDayKey());
  const can = canPunch(bundle, me, slot, period) && !locked;
  const mine = memberSlotFilled(bundle, me, slot, period);

  const save = async () => {
    if (title.trim() === '') return;
    setBusy(true);
    try {
      await saveItem(id, { position: slot, title: title.trim().slice(0, 80), kind: pair ? kind : 'together' });
      if (isNew) goBack();
    } catch {
      await confirm({ title: t('common.error.title'), body: t('common.offline'), confirm: t('common.ok') });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await confirm({ title: t('item.delete.title'), body: t('item.delete.body'), confirm: t('item.delete.confirm'), cancel: t('common.cancel'), danger: true }))) return;
    try {
      await removeItem(id, slot);
      goBack();
    } catch {
      await confirm({ title: t('common.error.title'), body: t('common.offline'), confirm: t('common.ok') });
    }
  };

  return (
    <Screen scroll palette={palette}>
      <Header title={isNew ? t('item.new') : t('item.title')} />
      <View style={{ gap: spacing.lg }}>
        {hidden ? (
          <Notice text={t('item.hidden.note')} icon="lock" />
        ) : canEdit ? (
          <Group>
            <Field label={t('item.name')} value={title} onChangeText={setTitle} maxLength={80} autoFocus={isNew} placeholder={t('item.name.placeholder')} testID="item-title" />
            {pair ? (
              <>
                <Segmented options={[{ value: 'together', label: t('item.together') }, { value: 'mutual', label: t('item.mutual') }, { value: 'secret', label: t('item.secret') }]} value={kind} onChange={setKind} />
                <Hint kind={kind} />
              </>
            ) : null}
            {dirty || isNew ? <BigButton label={t('common.save')} onPress={() => void save()} busy={busy} disabled={title.trim() === ''} testID="item-save" /> : null}
          </Group>
        ) : (
          <AppText variant="title">{shown}</AppText>
        )}

        {!isNew ? (
          <Group title={t('item.who')}>
            {members.map((member) => {
              const punch = bundle.punches.find((p) => p.slot === slot && p.userId === member.userId && p.period === period);
              return (
                <View key={member.userId} style={{ gap: spacing.xs }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 40 }}>
                    <Avatar name={member.name} color={member.color} />
                    <AppText variant="bodyBold" style={{ flex: 1 }}>
                      {member.userId === me ? t('common.you') : member.name}
                    </AppText>
                    <AppText variant="caption">{punch ? t('item.did') : t('item.notYet')}</AppText>
                  </View>
                  {punch?.note && member.userId !== me ? <AppText variant="body">“{punch.note}”</AppText> : null}
                </View>
              );
            })}
          </Group>
        ) : null}

        {!isNew && mine ? (
          <Group title={t('item.note')}>
            <Field value={note} onChangeText={setNoteText} maxLength={280} multiline placeholder={t('item.note.placeholder')} onEndEditing={() => setNote(id, slot, note.trim(), period)} testID="item-note" />
          </Group>
        ) : null}

        {!isNew && locked && !mine ? <Notice text={t('card.locked.short', { date: formatDay(startDay(card) ?? localDayKey(), language) })} icon="calendar" /> : null}
        {!isNew && can ? <BigButton label={t('card.did')} icon="check" onPress={() => void tapSlot(bundle, me, slot)} testID="item-did" /> : null}
        {!isNew && mine ? <BigButton label={t('card.undo.confirm')} icon="undo" tone="ghost" compact onPress={() => void tapSlot(bundle, me, slot)} /> : null}
        {!isNew && listed && canEdit && bundle.items.length > MIN_SLOTS ? <BigButton label={t('item.delete.confirm')} icon="trash" tone="danger" compact onPress={() => void remove()} /> : null}
        {isNew && bundle.items.length >= MAX_SLOTS ? <Notice text={t('item.max', { n: MAX_SLOTS })} /> : null}
      </View>
    </Screen>
  );
}

/** Bingonun orta karesi: herkes için dolu sayılır; sahibi üstündeki yazıyı (yıl ya da kısa bir söz) değiştirebilir. */
function CenterSquare({ bundle, me }: { bundle: CardBundle; me: string }) {
  const { t } = useTranslation();
  const { card } = bundle;
  const [label, setLabel] = useState(card.centerLabel);
  const [busy, setBusy] = useState(false);
  const owner = card.ownerId === me && !card.archived;
  const dirty = label.trim() !== card.centerLabel;

  const save = async () => {
    setBusy(true);
    try {
      await updateCard(card.id, { centerLabel: label.trim().slice(0, 12) });
      goBack();
    } catch {
      await confirm({ title: t('common.error.title'), body: t('common.offline'), confirm: t('common.ok') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll palette={paletteFor(card.theme, card.color)}>
      <Header title={t('item.center.title')} />
      <View style={{ gap: spacing.lg }}>
        <Notice text={t('item.center.note')} icon="info" />
        {owner ? (
          <Group>
            <Field label={t('item.center.label')} value={label} onChangeText={setLabel} maxLength={12} testID="center-label" />
            {dirty ? <BigButton label={t('common.save')} onPress={() => void save()} busy={busy} testID="center-save" /> : null}
          </Group>
        ) : (
          <AppText variant="title">{card.centerLabel}</AppText>
        )}
      </View>
    </Screen>
  );
}

function Hint({ kind }: { kind: ItemKind }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <AppText variant="caption" color={colors.muted}>
      {kind === 'together' ? t('item.together.hint') : kind === 'mutual' ? t('item.mutual.hint') : t('item.secret.hint')}
    </AppText>
  );
}
