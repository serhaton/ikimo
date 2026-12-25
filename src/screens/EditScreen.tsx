/**
 * Kart ayarları: ad, ödül, renk, işler, üyeler, widget'a sabitleme, yerel hatırlatma,
 * arşivleme, silme ve karttan ayrılma.
 */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, ColorPicker, Field, Group, Row, Toggle } from '@/components/common';
import { AppText, BigButton, goBack, Header, IconButton, Screen } from '@/components/ui';
import { visibleTitle } from '@/core/completion';
import { BINGO_FREE_SLOT, MAX_SLOTS } from '@/core/types';
import { useTranslation } from '@/i18n';
import { notifications } from '@/services/notifications';
import { deleteCard, leaveCard, updateCard, useCards } from '@/store/cards';
import { confirm } from '@/store/prompt';
import { useSettings } from '@/store/settings';
import { CARD_COLORS, paletteFor, spacing } from '@/theme';

import { go, goHome, useShownCard } from './actions';

const DEFAULT_HOUR = 20;

export function EditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { bundle, me } = useShownCard(id);
  const raw = useCards((x) => x.bundles[id]);
  const pinned = useSettings((x) => x.pinnedCardId === id);
  const reminder = useSettings((x) => x.localReminders[id]);
  const [title, setTitle] = useState(bundle?.card.title ?? '');
  const [reward, setReward] = useState(bundle?.card.reward ?? '');
  const [busy, setBusy] = useState(false);

  if (!bundle || !raw) {
    return (
      <Screen>
        <Header title={t('edit.title')} />
      </Screen>
    );
  }
  const { card, members } = bundle;
  const palette = paletteFor(card.theme, card.color);
  const owner = card.ownerId === me;
  const listed = card.kind === 'list' || card.kind === 'weekly';
  const dirty = title.trim() !== card.title || (card.rule === 'solo' && reward.trim() !== card.reward);

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      return true;
    } catch {
      await confirm({ title: t('common.error.title'), body: t('common.offline'), confirm: t('common.ok') });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = () => run(() => updateCard(id, { title: title.trim().slice(0, 60) || card.title, ...(card.rule === 'solo' ? { reward: reward.trim().slice(0, 120) } : {}) }));

  const setReminder = async (hour: number | null) => {
    if (hour !== null && !(await notifications.granted())) {
      const ok = await confirm({ icon: 'bell', title: t('notify.explain.title'), body: t('edit.reminder.explain'), confirm: t('notify.explain.confirm'), cancel: t('common.notNow') });
      if (!ok || !(await notifications.request())) return;
    }
    await notifications.setLocalReminder(id, hour);
  };

  const remove = async () => {
    if (!(await confirm({ icon: 'trash', title: t('edit.delete.title'), body: members.length > 1 ? t('edit.delete.bodyShared') : t('edit.delete.body'), confirm: t('edit.delete.confirm'), cancel: t('common.cancel'), danger: true }))) return;
    if (await run(() => deleteCard(id))) {
      void notifications.setStartReminder(id, '', null);
      void notifications.setLocalReminder(id, null);
      goHome();
    }
  };

  const leave = async () => {
    if (!(await confirm({ icon: 'out', title: t('edit.leave.title'), body: t('edit.leave.body'), confirm: t('edit.leave'), cancel: t('common.cancel'), danger: true }))) return;
    if (await run(() => leaveCard(id, me))) goHome();
  };

  const kick = async (userId: string, name: string) => {
    if (!(await confirm({ title: t('edit.kick.title', { name }), body: t('edit.kick.body'), confirm: t('edit.kick.confirm'), cancel: t('common.cancel'), danger: true }))) return;
    await run(() => leaveCard(id, userId));
  };

  return (
    <Screen scroll palette={palette}>
      <Header title={t('edit.title')} />
      <View style={{ gap: spacing.lg }}>
        {owner ? (
          <Group>
            <Field label={t('new.name')} value={title} onChangeText={setTitle} maxLength={60} testID="edit-title" />
            {card.rule === 'solo' ? <Field label={t('new.reward')} value={reward} onChangeText={setReward} maxLength={120} placeholder={t('new.reward.placeholder')} /> : null}
            {dirty ? <BigButton label={t('common.save')} compact onPress={() => void save()} busy={busy} testID="edit-save" /> : null}
            {raw.card.theme === 'classic' ? <ColorPicker label={t('new.color')} value={card.color} onChange={(color) => void run(() => updateCard(id, { color }))} colors={CARD_COLORS} /> : null}
          </Group>
        ) : null}

        {listed || card.kind === 'bingo' ? (
          <Group title={t('new.items')}>
            {bundle.items.map((item) => {
              // Bingonun ortası iş değil, bedava karedir: kendi satırıyla gösterilir.
              if (card.kind === 'bingo' && item.position === BINGO_FREE_SLOT) {
                return <Row key={item.id} title={card.centerLabel || t('item.center.title')} detail={t('item.center.detail')} onPress={() => go(`/card/${id}/item/${item.position}`)} testID="edit-center" />;
              }
              const shown = visibleTitle(bundle, item.position, me);
              return <Row key={item.id} title={shown === null ? t('item.hidden') : shown || t('item.empty', { n: item.position + 1 })} onPress={() => go(`/card/${id}/item/${item.position}`)} />;
            })}
            {listed && !card.archived && bundle.items.length < MAX_SLOTS ? <BigButton label={t('new.item.add')} icon="plus" tone="ghost" compact onPress={() => go(`/card/${id}/item/${bundle.items.length}`)} testID="edit-add-item" /> : null}
          </Group>
        ) : null}

        {card.rule !== 'solo' ? (
          <Group title={t('edit.members')}>
            {members.map((member) => (
              <View key={member.userId} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 }}>
                <Avatar name={member.name} color={member.color} />
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyBold">{member.userId === me ? t('common.you') : member.name}</AppText>
                  <AppText variant="caption" color={palette.muted}>
                    {member.role === 'approver' ? t('edit.role.approver') : member.userId === card.ownerId ? t('edit.role.owner') : t('edit.role.member')}
                  </AppText>
                </View>
                {owner && member.userId !== me && !card.demo && !card.singleDevice ? <IconButton icon="close" label={t('edit.kick.confirm')} plain onPress={() => void kick(member.userId, member.name)} /> : null}
              </View>
            ))}
            {owner && !card.demo && !card.singleDevice && members.length < card.maxMembers ? <BigButton label={t('invite.title')} icon="share" tone="ghost" compact onPress={() => go(`/card/${id}/invite`)} /> : null}
          </Group>
        ) : null}

        <Group title={t('edit.device')}>
          <Toggle label={t('edit.pin')} value={pinned} onChange={(on) => useSettings.getState().set({ pinnedCardId: on ? id : null })} />
          <AppText variant="caption" color={palette.muted}>
            {t('edit.pin.hint')}
          </AppText>
          <Toggle label={t('edit.reminder')} value={reminder !== undefined} onChange={(on) => void setReminder(on ? DEFAULT_HOUR : null)} />
          {reminder !== undefined ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <AppText variant="heading" style={{ flex: 1 }}>{`${String(reminder).padStart(2, '0')}:00`}</AppText>
              <IconButton icon="minus" label={t('edit.reminder.earlier')} onPress={() => void setReminder((reminder + 23) % 24)} />
              <IconButton icon="plus" label={t('edit.reminder.later')} onPress={() => void setReminder((reminder + 1) % 24)} />
            </View>
          ) : null}
        </Group>

        <Group>
          {owner ? <Toggle label={t('edit.archive')} value={card.archived} onChange={(archived) => void run(() => updateCard(id, { archived })).then((ok) => (ok && archived ? goHome() : undefined))} /> : null}
          {owner ? <Row icon="trash" title={t('edit.delete.confirm')} danger onPress={() => void remove()} testID="edit-delete" /> : <Row icon="out" title={t('edit.leave')} danger onPress={() => void leave()} testID="edit-leave" />}
        </Group>
        <BigButton label={t('common.done')} tone="ghost" compact onPress={goBack} />
      </View>
    </Screen>
  );
}
