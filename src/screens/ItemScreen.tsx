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
import { BINGO_FREE_SLOT, MAX_SLOTS, MIN_SLOTS, type ItemKind } from '@/core/types';
import { useTranslation } from '@/i18n';
import { removeItem, saveItem, setNote } from '@/store/cards';
import { confirm } from '@/store/prompt';
import { paletteFor, spacing, useTheme } from '@/theme';

import { periodOf, tapSlot, useShownCard } from './actions';

export function ItemScreen() {
  const { id, slot: slotParam } = useLocalSearchParams<{ id: string; slot: string }>();
  const slot = Number(slotParam);
  const { t } = useTranslation();
  const { bundle, me } = useShownCard(id);
  const item = bundle?.items.find((i) => i.position === slot);
  const shown = bundle ? visibleTitle(bundle, slot, me) : null;
  const [title, setTitle] = useState(shown ?? '');
  const [kind, setKind] = useState<ItemKind>(item?.kind ?? 'together');
  const period = bundle ? periodOf(bundle) : '';
  const myPunch = bundle?.punches.find((p) => p.slot === slot && p.userId === me && p.period === period);
  const [note, setNoteText] = useState(myPunch?.note ?? '');
  const [busy, setBusy] = useState(false);

  if (!bundle || !Number.isInteger(slot) || slot < 0 || (bundle.card.kind === 'bingo' && slot === BINGO_FREE_SLOT)) {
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
  const can = canPunch(bundle, me, slot, period);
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

        {!isNew && can ? <BigButton label={t('card.did')} icon="check" onPress={() => void tapSlot(bundle, me, slot)} testID="item-did" /> : null}
        {!isNew && mine ? <BigButton label={t('card.undo.confirm')} icon="undo" tone="ghost" compact onPress={() => void tapSlot(bundle, me, slot)} /> : null}
        {!isNew && listed && canEdit && bundle.items.length > MIN_SLOTS ? <BigButton label={t('item.delete.confirm')} icon="trash" tone="danger" compact onPress={() => void remove()} /> : null}
        {isNew && bundle.items.length >= MAX_SLOTS ? <Notice text={t('item.max', { n: MAX_SLOTS })} /> : null}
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
