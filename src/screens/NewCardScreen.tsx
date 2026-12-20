/**
 * Yeni kart: hazır bir kart seçilir (kiminle doldurulacağına göre bölümlenmiş); ad ve ödül
 * yazılır. Delik sayısı, kural ve renk "Kartı özelleştir" altında kapalı durur. Tek kişilik kart giriş istemez. Ortak kart önce burada hazırlanır; giriş, kart
 * gönderilmeden hemen önce istenir. Ücretsiz sınıra gelince sebep açıkça söylenir.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { PackBadge, PackChip } from '@/components/card/PackBadge';
import { PunchCard } from '@/components/card/PunchCard';
import { Stamp } from '@/components/card/Stamp';
import { ColorPicker, Field, Group, Label, Notice, Row, Steps, Toggle } from '@/components/common';
import { AppText, BigButton, Header, Icon, IconButton, PressableScale, Screen, Segmented } from '@/components/ui';
import { canUseTheme, FREE_LIMITS, type LimitReason } from '@/core/limits';
import { visiblePacks } from '@/core/seasons';
import { localDayKey } from '@/core/weekly';
import { MAX_MEMBERS, MAX_SLOTS, MIN_SLOTS, type CompletionRule, type ItemKind, type ThemeId } from '@/core/types';
import { PACKS } from '@/data/packs';
import { AUDIENCES, coupleTemplateId, draftFromTemplate, templateById, TEMPLATES, type Template } from '@/data/templates';
import { canOfferRewarded } from '@/game/adPolicy';
import { deviceRegion, useTranslation, type TranslationKey } from '@/i18n';
import { seasonStarts } from '@/services/account';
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
import { CARD_COLORS, paletteFor, palettes, radius, s, spacing, useTheme } from '@/theme';

import { adUserNow, checkLimit, formatDay, go, grantExtraSlot, grantThemeTrial, replace, useCardWidth, watchRewarded } from './actions';

const RULE_LABEL: Record<CompletionRule, TranslationKey> = { solo: 'rule.solo', pair: 'rule.pair', rows: 'rule.rows', approver: 'rule.approver', pool: 'rule.pool' };
const RULE_HINT: Record<CompletionRule, TranslationKey> = { solo: 'rule.solo.hint', pair: 'rule.pair.hint', rows: 'rule.rows.hint', approver: 'rule.approver.hint', pool: 'rule.pool.hint' };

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
  const params = useLocalSearchParams<{ template?: string; first?: string; pack?: string }>();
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
  const [draft, setDraft] = useState<CardDraft | null>(() => (template ? draftFromTemplate(template, language, canUseTheme(entitlements, template.pack, null, now), undefined, seasonStarts()) : null));
  const [childName, setChildName] = useState('');
  const [busy, setBusy] = useState(false);
  /** Ayrıntılar (delik sayısı, kural, renk) kapalı gelir: ilk kart iki alanla oluşturulabilsin. */
  const [more, setMore] = useState(false);
  const [showItems, setShowItems] = useState(false);
  const today = localDayKey();

  // Plus'ta bütün paketler açıktır; bölgeye göre gizlenmez.
  const packs = useMemo(() => visiblePacks({ region: deviceRegion(), language }, showAll || entitlements.plus), [language, showAll, entitlements.plus]);
  /** Paket seçici: "Hepsi" ya da tek paket. `?pack=` ile belirli bir paketle açılabilir. */
  const [packFilter, setPackFilter] = useState<'all' | ThemeId>(() => (params.pack && (packs as string[]).includes(params.pack) ? (params.pack as ThemeId) : 'all'));
  const choices = useMemo(() => TEMPLATES.filter((x) => packs.includes(x.pack) && (packFilter === 'all' || x.pack === packFilter)), [packs, packFilter]);
  const locked = (pack: ThemeId) => !canUseTheme(entitlements, pack, null, now);

  const pick = (next: Template) => {
    setTemplate(next);
    setTrial(false);
    setDraft(draftFromTemplate(next, language, canUseTheme(entitlements, next.pack, null, now), undefined, seasonStarts()));
  };

  const patch = (change: Partial<CardDraft>) => setDraft((d) => (d ? { ...d, ...change } : d));

  if (!template || !draft) {
    const featured = coupleTemplateId(today);
    return (
      <Screen scroll>
        <Header title={t('new.title')} />
        <AppText variant="body" color={colors.muted} style={{ marginBottom: spacing.md }}>
          {t('new.pick')}
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -spacing.md, marginBottom: spacing.md, flexGrow: 0 }} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.md }}>
          <PressableScale onPress={() => setPackFilter('all')} accessibilityLabel={t('new.pack.all')} accessibilityState={{ selected: packFilter === 'all' }} testID="pack-all">
            <View style={{ paddingVertical: s(8), paddingHorizontal: s(14), minHeight: s(46), justifyContent: 'center', borderRadius: radius.pill, backgroundColor: packFilter === 'all' ? colors.primary : colors.surface, borderWidth: 2, borderColor: packFilter === 'all' ? colors.primary : colors.line }}>
              <AppText variant="label" color={packFilter === 'all' ? colors.onPrimary : colors.ink}>
                {t('new.pack.all')}
              </AppText>
            </View>
          </PressableScale>
          {packs.map((pack) => (
            <PressableScale key={pack} onPress={() => setPackFilter(pack)} accessibilityLabel={t(`pack.${pack}.name`)} accessibilityState={{ selected: packFilter === pack }} testID={`pack-${pack}`}>
              <PackChip pack={pack} selected={packFilter === pack} locked={locked(pack)} />
            </PressableScale>
          ))}
        </ScrollView>
        <View style={{ gap: spacing.lg }}>
          {packFilter !== 'all' && locked(packFilter) ? (
            <Group>
              <Row icon="crown" title={t('new.theme.title', { pack: t(`pack.${packFilter}.name`) })} detail={t('new.pack.lockedHint')} onPress={() => go(`/packs/${packFilter}`)} testID="pack-see" />
            </Group>
          ) : null}
          {AUDIENCES.map((audience) => {
            const list = choices.filter((x) => x.audience === audience).sort((x, y) => Number(y.id === featured) - Number(x.id === featured));
            if (list.length === 0) return null;
            return (
              <View key={audience} style={{ gap: spacing.sm }}>
                <Label>{t(`new.group.${audience}`)}</Label>
                {list.map((choice) => {
                  const hero = choice.id === featured;
                  const palette = hero ? palettes.valentine : paletteFor(choice.pack, choice.color);
                  const stamp = choice.rule === 'pair' ? 'heart' : PACKS[choice.pack].stamp;
                  const title = draftFromTemplate(choice, language, false).title;
                  return (
                    <PressableScale key={choice.id} onPress={() => pick(choice)} accessibilityLabel={title} accessibilityHint={choice.blurb[language]} testID={`template-${choice.id}`}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: hero ? palette.card : colors.surface, borderWidth: 1, borderColor: hero ? palette.card : colors.line }}>
                        <View style={{ width: s(52), height: s(52), borderRadius: radius.sm, backgroundColor: hero ? palette.bg : palette.card, alignItems: 'center', justifyContent: 'center' }}>
                          <Stamp shape={stamp} size={s(30)} state="full" fill={hero ? palette.card : (palette.stampFills?.[0] ?? palette.bg)} ink={palette.onCard} />
                        </View>
                        <View style={{ flex: 1, gap: s(2) }}>
                          <AppText variant="bodyBold" color={hero ? palette.onCard : colors.ink}>
                            {title}
                          </AppText>
                          <AppText variant="caption" color={hero ? palette.onCard : colors.muted}>
                            {choice.blurb[language]}
                          </AppText>
                          <View style={{ marginTop: s(4) }}>
                            <PackBadge pack={choice.pack} locked={locked(choice.pack)} />
                          </View>
                        </View>
                        <Icon name="chevron" color={hero ? palette.onCard : colors.muted} size={18} />
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
            );
          })}
          <BigButton label={t('home.code')} icon="key" tone="ghost" compact onPress={() => go('/k')} />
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

  /** Sınır denetimine giden istek. Denemeyle açılan tema satın alınmış sayılmaz: klasik gibi sayılır. */
  const limitRequest = (d: CardDraft) => ({ kind: d.kind, shared: d.rule !== 'solo' && !d.singleDevice, maxMembers: d.maxMembers, theme: trial ? ('classic' as const) : d.theme });
  /** Sınırın sebebi, kullanıcının durumuna göre: paketi olan, ortak kart hakkını nasıl kullanacağını da okur. */
  const limitText = (reason: LimitReason, d: CardDraft): string => {
    if (reason === 'sharedLimit' && entitlements.packs.length > 0) return t('limit.sharedLimit.owner');
    return t(`limit.${reason}`, { n: FREE_LIMITS.soloCards, kind: t(`kind.${d.kind}`) });
  };
  // Düğmeye basmadan önce de görünsün: bu kart şu anki plana sığıyor mu?
  const heads = checkLimit(limitRequest({ ...draft, singleDevice: single }), profileFor(user && !single ? 'account' : 'device').id);
  const headsUp = !heads.ok && heads.reason !== 'theme' && heads.reason !== 'groupSize' ? limitText(heads.reason, draft) : null;

  /** Sınır: sebep açıkça söylenir; uygunsa ödüllü reklam ya da Plus önerilir. `true` ise devam edilir. */
  const passLimit = async (final: CardDraft, ownerId: string): Promise<boolean> => {
    const check = checkLimit(limitRequest(final), ownerId);
    if (check.ok) return true;
    const reason = limitText(check.reason, final);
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

  const needsAccount = shared && !single;
  const sharedRules = rules.filter((rule) => rule !== 'solo');
  const filledItems = draft.items.filter((item) => item.title.trim() !== '');

  return (
    <Screen scroll>
      <Header title={params.first ? t('new.first.title') : t('new.title')} right={params.first ? undefined : <IconButton icon="grid" label={t('new.change')} onPress={() => setTemplate(null)} plain />} />
      <View style={{ gap: spacing.lg }}>
        {needsAccount ? <Steps labels={[t('steps.card'), t('steps.signIn'), t('steps.invite')]} current={0} /> : null}
        <View style={{ alignItems: 'center', gap: spacing.sm }}>
          <PunchCard bundle={preview} me={preview.card.ownerId} width={width} compact={draft.kind !== 'bingo'} />
          <AppText variant="caption" color={colors.muted} center>
            {template.blurb[language]}
          </AppText>
        </View>

        <Group>
          <Field label={t('new.name')} value={draft.title} onChangeText={(title) => patch({ title })} maxLength={60} testID="new-title" />
          <Field label={needsAccount ? t('new.myReward') : t('new.reward')} value={draft.reward} onChangeText={(reward) => patch({ reward })} maxLength={120} placeholder={t('new.reward.placeholder')} testID="new-reward" />
          <AppText variant="caption" color={colors.muted}>
            {needsAccount ? t('new.reward.locked') : t('new.reward.hint')}
          </AppText>
        </Group>
        {draft.startsOn && draft.startsOn > localDayKey() ? <Notice text={t('new.starts', { date: formatDay(draft.startsOn, language) })} icon="calendar" /> : null}

        {/* Hazır hâli ortak olan kartta (çift, ev işleri) bu soru ayrıntılara iner. */}
        {rules.length > 1 && (template.rule === 'solo' || more) ? (
          <Group title={t('new.who')}>
            <Segmented options={[{ value: 'solo', label: t('new.alone') }, { value: 'shared', label: t('new.together') }]} value={shared ? 'shared' : 'solo'} onChange={(v) => setRule(v === 'solo' ? 'solo' : (sharedRules[0] ?? 'pair'))} />
            <AppText variant="caption" color={colors.muted}>
              {t(RULE_HINT[draft.rule])}
            </AppText>
          </Group>
        ) : null}

        {/* Tek telefon seçeneği çocuk kartında baştan görünür; kuponlarda ayrıntılara iner. */}
        {draft.rule === 'approver' && (template.singleDevice || more) ? (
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

        {listed ? (
          <Group>
            <Row icon="doc" title={t('new.items.count', { n: filledItems.length })} detail={showItems ? undefined : filledItems.slice(0, 3).map((item) => item.title).join(', ')} right={<Icon name={showItems ? 'minus' : 'edit'} color={colors.muted} size={18} />} onPress={() => setShowItems((v) => !v)} testID="toggle-items" />
            {showItems
              ? draft.items.map((item, index) => (
                  <View key={index} style={{ gap: spacing.xs }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                      <View style={{ flex: 1 }}>
                        <Field value={item.title} onChangeText={(title) => setItem(index, title)} maxLength={80} placeholder={t('new.item.placeholder', { n: index + 1 })} accessibilityLabel={t('new.item.placeholder', { n: index + 1 })} />
                      </View>
                      <IconButton icon="close" label={t('new.item.remove')} plain disabled={draft.items.length <= MIN_SLOTS} onPress={() => patch({ items: draft.items.filter((_, i) => i !== index) })} />
                    </View>
                    {draft.rule === 'pair' && more ? (
                      <Segmented
                        options={[{ value: 'together', label: t('item.together') }, { value: 'mutual', label: t('item.mutual') }, { value: 'secret', label: t('item.secret') }]}
                        value={item.kind}
                        onChange={(kind) => setItemKind(index, kind)}
                      />
                    ) : null}
                  </View>
                ))
              : null}
            {showItems && draft.items.length < MAX_SLOTS ? <BigButton label={t('new.item.add')} icon="plus" tone="ghost" compact onPress={() => patch({ items: [...draft.items, { title: '', kind: 'together' }] })} /> : null}
          </Group>
        ) : null}
        {draft.kind === 'bingo' ? <Notice text={t('new.bingo.hint')} /> : null}

        {wantsTheme && !themedAllowed ? (
          <Group>
            <Row icon="crown" title={t('new.theme.title', { pack: t(`pack.${template.pack}.name`) })} detail={t('new.theme.locked')} onPress={() => go(`/packs/${template.pack}`)} testID="theme-see" />
            {trialOffer ? <BigButton label={t('new.theme.trial')} icon="play" tone="secondary" compact onPress={() => void startTrial()} testID="theme-trial" /> : null}
          </Group>
        ) : null}

        {headsUp ? (
          <Group title={t('limit.heads')}>
            <AppText variant="caption" color={colors.ink}>
              {headsUp}
            </AppText>
            <Row icon="crown" title={t('limit.compare')} onPress={() => go('/plus')} testID="limit-compare" />
          </Group>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <BigButton label={needsAccount ? t('new.send') : t('new.create')} icon={needsAccount ? 'share' : 'check'} onPress={() => void create()} busy={busy} testID="create-card" />
          {needsAccount && !user ? <AppText variant="caption" color={colors.muted} center>{t('new.signInNote')}</AppText> : null}
        </View>

        <View style={{ gap: spacing.md }}>
          <BigButton label={more ? t('new.less') : t('new.more.settings')} icon={more ? 'minus' : 'settings'} tone="ghost" compact onPress={() => setMore((v) => !v)} testID="more-settings" />
          {more && countable ? (
            <Group>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Label>{t('new.slots')}</Label>
                  <AppText variant="heading">{draft.slots}</AppText>
                </View>
                <IconButton icon="minus" label={t('new.fewer')} disabled={draft.slots <= MIN_SLOTS} onPress={() => patch({ slots: Math.max(MIN_SLOTS, draft.slots - 1) })} />
                <IconButton icon="plus" label={t('new.more')} disabled={draft.slots >= MAX_SLOTS} onPress={() => patch({ slots: Math.min(MAX_SLOTS, draft.slots + 1) })} />
              </View>
            </Group>
          ) : null}
          {more && shared && sharedRules.length > 1 ? (
            <Group title={t('new.how')}>
              {sharedRules.map((rule) => (
                <Row key={rule} title={t(RULE_LABEL[rule])} detail={t(RULE_HINT[rule])} right={draft.rule === rule ? <Icon name="check" color={colors.primary} size={20} /> : <View />} onPress={() => setRule(rule)} testID={`rule-${rule}`} />
              ))}
            </Group>
          ) : null}
          {more && groupRule ? (
            <Group title={t('new.members')}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <AppText variant="heading" style={{ flex: 1 }}>{draft.maxMembers}</AppText>
                <IconButton icon="minus" label={t('new.fewer')} disabled={draft.maxMembers <= 2} onPress={() => patch({ maxMembers: draft.maxMembers - 1 })} />
                <IconButton icon="plus" label={t('new.more')} disabled={draft.maxMembers >= MAX_MEMBERS} onPress={() => patch({ maxMembers: draft.maxMembers + 1 })} />
              </View>
              {!entitlements.plus && draft.maxMembers > FREE_LIMITS.maxMembers ? <Notice text={t('limit.groupSize')} icon="crown" /> : null}
            </Group>
          ) : null}
          {more && draft.theme === 'classic' ? (
            <Group title={t('new.look')}>
              <ColorPicker label={t('new.color')} value={draft.color} onChange={(color) => patch({ color })} colors={CARD_COLORS} />
            </Group>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
