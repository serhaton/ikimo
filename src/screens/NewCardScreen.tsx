/**
 * Yeni kart: hazır bir kart seçilir, sonra adı, delik sayısı, ödülü ve kiminle doldurulacağı
 * ayarlanır. Tek kişilik kart giriş istemez. Ortak kart önce burada hazırlanır; giriş, kart
 * gönderilmeden hemen önce istenir. Ücretsiz sınıra gelince sebep açıkça söylenir.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { PunchCard } from '@/components/card/PunchCard';
import { ColorPicker, Field, Group, Label, Notice, Row, Toggle } from '@/components/common';
import { AppText, BigButton, Header, IconButton, PressableScale, Screen, Segmented } from '@/components/ui';
import { canUseTheme, FREE_LIMITS } from '@/core/limits';
import { visiblePacks } from '@/core/seasons';
import { MAX_MEMBERS, MAX_SLOTS, MIN_SLOTS, type CompletionRule, type ItemKind } from '@/core/types';
import { PACKS } from '@/data/packs';
import { draftFromTemplate, templateById, TEMPLATES, type Template } from '@/data/templates';
import { canOfferRewarded } from '@/game/adPolicy';
import { deviceRegion, useTranslation, type TranslationKey } from '@/i18n';
import { useRewardedOfferable } from '@/services/ads';
import { useNow } from '@/services/clock';
import { useAuth } from '@/services/auth';
import { bundleFromDraft } from '@/services/data/LocalRepository';
import type { CardDraft } from '@/services/data/types';
import { newId } from '@/services/storage';
import { useEntitlements } from '@/services/store';
import { createCard, profileFor } from '@/store/cards';
import { setPendingDraft } from '@/store/pending';
import { confirm } from '@/store/prompt';
import { useSettings } from '@/store/settings';
import { CARD_COLORS, paletteFor, radius, spacing, useTheme } from '@/theme';

import { adUserNow, checkLimit, go, grantExtraSlot, grantThemeTrial, replace, useCardWidth, watchRewarded } from './actions';

const RULE_LABEL: Record<CompletionRule, TranslationKey> = { solo: 'rule.solo', pair: 'rule.pair', rows: 'rule.rows', approver: 'rule.approver', pool: 'rule.pool' };
const RULE_HINT: Record<CompletionRule, TranslationKey> = { solo: 'rule.solo.hint', pair: 'rule.pair.hint', rows: 'rule.rows.hint', approver: 'rule.approver.hint', pool: 'rule.pool.hint' };
const KIND_LABEL = { punch: 'kind.punch', bingo: 'kind.bingo', list: 'kind.list', weekly: 'kind.weekly', coupon: 'kind.coupon' } as const satisfies Record<string, TranslationKey>;

/** Kart türüne göre seçilebilen kurallar. */
function rulesFor(template: Template): CompletionRule[] {
  switch (template.kind) {
    case 'punch':
      return ['solo', 'pair', 'rows', 'approver', 'pool'];
    case 'bingo':
      return ['solo', 'pair'];
    case 'list':
      return ['solo', 'pair', 'pool'];
    case 'weekly':
      return ['solo', 'pool'];
    case 'coupon':
      return ['approver'];
  }
}

export function NewCardScreen() {
  const params = useLocalSearchParams<{ template?: string; first?: string }>();
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const entitlements = useEntitlements();
  const showAll = useSettings((x) => x.showAllPacks);
  const user = useAuth((x) => x.user);
  const width = useCardWidth();
  const offerable = useRewardedOfferable();
  const now = useNow();

  const [template, setTemplate] = useState<Template | null>(() => (params.template ? (templateById(params.template) ?? null) : null));
  const [cardId] = useState(() => newId());
  const [trial, setTrial] = useState(false);
  const themedAllowed = template ? canUseTheme(entitlements, template.pack, null, now) || trial : true;
  const [draft, setDraft] = useState<CardDraft | null>(() => (template ? draftFromTemplate(template, language, canUseTheme(entitlements, template.pack, null, now)) : null));
  const [childName, setChildName] = useState('');
  const [busy, setBusy] = useState(false);

  const packs = useMemo(() => visiblePacks({ region: deviceRegion(), language }, showAll), [language, showAll]);
  const choices = useMemo(() => TEMPLATES.filter((x) => packs.includes(x.pack)), [packs]);

  const pick = (next: Template) => {
    setTemplate(next);
    setTrial(false);
    setDraft(draftFromTemplate(next, language, canUseTheme(entitlements, next.pack, null, now)));
  };

  const patch = (change: Partial<CardDraft>) => setDraft((d) => (d ? { ...d, ...change } : d));

  if (!template || !draft) {
    return (
      <Screen scroll>
        <Header title={t('new.title')} />
        <AppText variant="body" color={colors.muted} style={{ marginBottom: spacing.md }}>
          {t('new.pick')}
        </AppText>
        <View style={{ gap: spacing.sm }}>
          {choices.map((choice) => {
            const palette = paletteFor(choice.pack, choice.color);
            return (
              <PressableScale key={choice.id} onPress={() => pick(choice)} accessibilityLabel={choice.title[language].replace('{year}', '')} testID={`template-${choice.id}`}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
                  <View style={{ width: spacing.xl, height: spacing.xl, borderRadius: spacing.sm, backgroundColor: palette.card }} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyBold">{draftFromTemplate(choice, language, false).title}</AppText>
                    <AppText variant="caption" color={colors.muted}>
                      {t(KIND_LABEL[choice.kind])} · {t(RULE_LABEL[choice.rule])}
                      {choice.pack !== 'classic' ? ` · ${t(`pack.${choice.pack}.name`)}` : ''}
                    </AppText>
                  </View>
                </View>
              </PressableScale>
            );
          })}
        </View>
      </Screen>
    );
  }

  const shared = draft.rule !== 'solo';
  const single = draft.rule === 'approver' && draft.singleDevice === true;
  const rules = rulesFor(template);
  const countable = draft.kind === 'punch' || draft.kind === 'coupon';
  const listed = draft.kind === 'list' || draft.kind === 'weekly';
  const groupRule = draft.rule === 'rows' || draft.rule === 'pool';
  const preview = bundleFromDraft({ ...draft, id: cardId, slots: listed ? Math.max(draft.items.length, MIN_SLOTS) : draft.slots }, profileFor('device'));
  const wantsTheme = template.pack !== 'classic';
  const trialOffer = wantsTheme && !themedAllowed && offerable && canOfferRewarded('themeTrial', 'newCard', adUserNow());

  const setRule = (rule: CompletionRule) => {
    const pair = rule === 'pair';
    patch({
      rule,
      maxMembers: rule === 'solo' ? 1 : rule === 'pair' || rule === 'approver' ? 2 : Math.max(2, draft.maxMembers),
      stamp: pair ? 'heart' : PACKS[draft.theme].stamp,
      singleDevice: rule === 'approver' ? draft.singleDevice : false,
      ownerRole: rule === 'approver' ? (draft.ownerRole ?? 'approver') : 'owner',
    });
  };

  const setItem = (index: number, title: string) => patch({ items: draft.items.map((item, i) => (i === index ? { ...item, title } : item)) });
  const setItemKind = (index: number, kind: ItemKind) => patch({ items: draft.items.map((item, i) => (i === index ? { ...item, kind } : item)) });

  const startTrial = async () => {
    if ((await watchRewarded()) !== 'earned') return;
    grantThemeTrial(cardId, template.pack);
    setTrial(true);
    patch({ theme: template.pack, stamp: draft.rule === 'pair' ? 'heart' : PACKS[template.pack].stamp });
  };

  /** Sınır: sebep açıkça söylenir; uygunsa ödüllü reklam ya da Plus önerilir. `true` ise devam edilir. */
  const passLimit = async (final: CardDraft, ownerId: string): Promise<boolean> => {
    const check = checkLimit({ kind: final.kind, shared: final.rule !== 'solo' && !final.singleDevice, maxMembers: final.maxMembers, theme: trial ? 'classic' : final.theme }, ownerId);
    if (check.ok) return true;
    const reason = t(`limit.${check.reason}`, { n: FREE_LIMITS.soloCards });
    if (check.rewardable && check.reason === 'soloLimit' && offerable && canOfferRewarded('extraSlot', 'limit', adUserNow())) {
      const watch = await confirm({ icon: 'play', title: t('limit.title'), body: `${reason} ${t('limit.adOffer')}`, confirm: t('limit.watch'), cancel: t('limit.seePlus') });
      if (!watch) {
        go('/plus');
        return false;
      }
      if ((await watchRewarded()) !== 'earned') return false;
      grantExtraSlot();
      return true;
    }
    if (await confirm({ icon: 'crown', title: t('limit.title'), body: reason, confirm: t('limit.seePlus'), cancel: t('common.notNow') })) go('/plus');
    return false;
  };

  const create = async () => {
    const title = draft.title.trim();
    if (!title) {
      await confirm({ title: t('new.needTitle'), confirm: t('common.ok') });
      return;
    }
    const items = listed ? draft.items.filter((item) => item.title.trim() !== '').map((item) => ({ ...item, title: item.title.trim() })) : draft.items;
    if (listed && items.length < MIN_SLOTS) {
      await confirm({ title: t('new.needItems', { n: MIN_SLOTS }), confirm: t('common.ok') });
      return;
    }
    const final: CardDraft = { ...draft, id: cardId, title, reward: draft.reward.trim(), items, slots: listed ? items.length : draft.slots, singleDevice: single };
    if (single) final.guest = { id: `guest-${newId()}`, name: childName.trim() || t('new.child.default'), color: '#9CCBF5', role: 'member' };
    const needsAccount = shared && !single;
    const home = user && !single ? 'account' : 'device';
    if (!(await passLimit(final, profileFor(home).id))) return;
    if (needsAccount && !user) {
      // Kart hazır; giriş, gönderilmeden hemen önce istenir.
      setPendingDraft(final);
      go('/sign-in?reason=share');
      return;
    }
    setBusy(true);
    try {
      const bundle = await createCard(final, home);
      replace(needsAccount ? `/card/${bundle.card.id}/invite` : `/card/${bundle.card.id}`);
    } catch {
      await confirm({ title: t('common.error.title'), body: t('common.offline'), confirm: t('common.ok') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Header title={t('new.title')} right={params.first ? undefined : <IconButton icon="grid" label={t('new.change')} onPress={() => setTemplate(null)} plain />} />
      <View style={{ gap: spacing.lg }}>
        <View style={{ alignItems: 'center' }}>
          <PunchCard bundle={preview} me={preview.card.ownerId} width={width} compact={draft.kind !== 'bingo'} />
        </View>

        <Group>
          <Field label={t('new.name')} value={draft.title} onChangeText={(title) => patch({ title })} maxLength={60} testID="new-title" />
          {countable ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Label>{t('new.slots')}</Label>
                <AppText variant="heading">{draft.slots}</AppText>
              </View>
              <IconButton icon="minus" label={t('new.fewer')} disabled={draft.slots <= MIN_SLOTS} onPress={() => patch({ slots: Math.max(MIN_SLOTS, draft.slots - 1) })} />
              <IconButton icon="plus" label={t('new.more')} disabled={draft.slots >= MAX_SLOTS} onPress={() => patch({ slots: Math.min(MAX_SLOTS, draft.slots + 1) })} />
            </View>
          ) : null}
          <Field label={shared && !single ? t('new.myReward') : t('new.reward')} value={draft.reward} onChangeText={(reward) => patch({ reward })} maxLength={120} placeholder={t('new.reward.placeholder')} testID="new-reward" />
          {shared && !single ? <AppText variant="caption" color={colors.muted}>{t('new.reward.locked')}</AppText> : null}
        </Group>

        {rules.length > 1 ? (
          <Group title={t('new.who')}>
            <Segmented options={[{ value: 'solo', label: t('new.alone') }, { value: 'shared', label: t('new.together') }]} value={shared ? 'shared' : 'solo'} onChange={(v) => setRule(v === 'solo' ? 'solo' : (rules.find((r) => r !== 'solo') ?? 'pair'))} />
            {shared
              ? rules
                  .filter((rule) => rule !== 'solo')
                  .map((rule) => <Row key={rule} title={t(RULE_LABEL[rule])} detail={t(RULE_HINT[rule])} icon={draft.rule === rule ? 'check' : undefined} onPress={() => setRule(rule)} testID={`rule-${rule}`} />)
              : null}
          </Group>
        ) : null}

        {draft.rule === 'approver' ? (
          <Group title={t('new.approver')}>
            <Toggle label={t('new.single')} value={single} onChange={(singleDevice) => patch({ singleDevice, ownerRole: singleDevice ? 'approver' : draft.ownerRole })} />
            <AppText variant="caption" color={colors.muted}>{t('new.single.hint')}</AppText>
            {single ? (
              <Field label={t('new.child')} value={childName} onChangeText={setChildName} maxLength={30} placeholder={t('new.child.default')} />
            ) : (
              <Segmented options={[{ value: 'approver', label: t('new.iApprove') }, { value: 'owner', label: t('new.theyApprove') }]} value={draft.ownerRole ?? 'approver'} onChange={(ownerRole) => patch({ ownerRole })} />
            )}
          </Group>
        ) : null}

        {groupRule ? (
          <Group title={t('new.members')}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <AppText variant="heading" style={{ flex: 1 }}>{draft.maxMembers}</AppText>
              <IconButton icon="minus" label={t('new.fewer')} disabled={draft.maxMembers <= 2} onPress={() => patch({ maxMembers: draft.maxMembers - 1 })} />
              <IconButton icon="plus" label={t('new.more')} disabled={draft.maxMembers >= MAX_MEMBERS} onPress={() => patch({ maxMembers: draft.maxMembers + 1 })} />
            </View>
            {!entitlements.plus && draft.maxMembers > FREE_LIMITS.maxMembers ? <Notice text={t('limit.groupSize')} icon="crown" /> : null}
          </Group>
        ) : null}

        {listed ? (
          <Group title={t('new.items')}>
            {draft.items.map((item, index) => (
              <View key={index} style={{ gap: spacing.xs }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <Field value={item.title} onChangeText={(title) => setItem(index, title)} maxLength={80} placeholder={t('new.item.placeholder', { n: index + 1 })} accessibilityLabel={t('new.item.placeholder', { n: index + 1 })} />
                  </View>
                  <IconButton icon="close" label={t('new.item.remove')} plain disabled={draft.items.length <= MIN_SLOTS} onPress={() => patch({ items: draft.items.filter((_, i) => i !== index) })} />
                </View>
                {draft.rule === 'pair' ? (
                  <Segmented
                    options={[{ value: 'together', label: t('item.together') }, { value: 'mutual', label: t('item.mutual') }, { value: 'secret', label: t('item.secret') }]}
                    value={item.kind}
                    onChange={(kind) => setItemKind(index, kind)}
                  />
                ) : null}
              </View>
            ))}
            {draft.items.length < MAX_SLOTS ? <BigButton label={t('new.item.add')} icon="plus" tone="ghost" compact onPress={() => patch({ items: [...draft.items, { title: '', kind: 'together' }] })} /> : null}
          </Group>
        ) : null}
        {draft.kind === 'bingo' ? <Notice text={t('new.bingo.hint')} /> : null}

        <Group title={t('new.look')}>
          {draft.theme === 'classic' ? <ColorPicker label={t('new.color')} value={draft.color} onChange={(color) => patch({ color })} colors={CARD_COLORS} /> : <AppText variant="bodyBold">{t(`pack.${draft.theme}.name`)}</AppText>}
          {wantsTheme && !themedAllowed ? (
            <View style={{ gap: spacing.sm }}>
              <AppText variant="caption" color={colors.muted}>{t('new.theme.locked', { pack: t(`pack.${template.pack}.name`) })}</AppText>
              {trialOffer ? <BigButton label={t('new.theme.trial')} icon="play" tone="secondary" compact onPress={() => void startTrial()} testID="theme-trial" /> : null}
              <BigButton label={t('new.theme.see')} tone="ghost" compact onPress={() => go(`/packs/${template.pack}`)} />
            </View>
          ) : null}
        </Group>

        <BigButton label={shared && !single ? t('new.send') : t('new.create')} icon={shared && !single ? 'share' : 'check'} onPress={() => void create()} busy={busy} testID="create-card" />
        {shared && !single && !user ? <AppText variant="caption" color={colors.muted} center>{t('new.signInNote')}</AppText> : null}
      </View>
    </Screen>
  );
}
