/**
 * İlk açılış, iki kısa adım. Giriş istemez.
 *  1. Dene: küçük bir ortak kartta kalbe dokunulur; karşı tarafın yarısı da dolunca kalp
 *     tamamlanır. Uygulamanın ne yaptığı anlatılmaz, gösterilir.
 *  2. "Kiminle?": cevaba göre ilk kart hazır gelir. Davetle gelen biri kodunu buradan girer.
 * Ortak bir seçenekte kart önce hazırlanır, giriş kart gönderilmeden hemen önce istenir.
 */
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Stamp } from '@/components/card/Stamp';
import { Label, Tag } from '@/components/common';
import { AppText, BigButton, Icon, PressableScale, Screen, type IconName } from '@/components/ui';
import { APP_NAME } from '@/config';
import { packMatchesLocale, valentineSeason } from '@/core/seasons';
import { localDayKey } from '@/core/weekly';
import { templateForIntent } from '@/data/templates';
import { deviceRegion, useTranslation, type TranslationKey } from '@/i18n';
import { track } from '@/services/analytics';
import { audio } from '@/services/audio';
import { haptics } from '@/services/haptics';
import { useSettings, type Intent } from '@/store/settings';
import { fonts, HIT, palettes, radius, s, spacing, useTheme } from '@/theme';

import { replace, useCardWidth } from './actions';

const OPTIONS: readonly { intent: Intent; icon: IconName; label: TranslationKey; hint: TranslationKey }[] = [
  { intent: 'partner', icon: 'heart', label: 'welcome.partner', hint: 'welcome.partner.hint' },
  { intent: 'roommates', icon: 'people', label: 'welcome.roommates', hint: 'welcome.roommates.hint' },
  { intent: 'family', icon: 'person', label: 'welcome.family', hint: 'welcome.family.hint' },
  { intent: 'goals', icon: 'bolt', label: 'welcome.goals', hint: 'welcome.goals.hint' },
  { intent: 'newyear', icon: 'calendar', label: 'welcome.newyear', hint: 'welcome.newyear.hint' },
  { intent: 'ramadan', icon: 'moon', label: 'welcome.ramadan', hint: 'welcome.ramadan.hint' },
];

const DEMO_HEARTS = 3;
type Half = readonly [boolean, boolean];

/** Dokunulabilen örnek kart: senin yarın, ardından karşı tarafın yarısı. */
function DemoCard({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const palette = palettes.valentine;
  const width = useCardWidth();
  const [hearts, setHearts] = useState<readonly Half[]>(() => Array.from({ length: DEMO_HEARTS }, () => [false, false] as const));
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const filled = useRef(0);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const full = hearts.filter((h) => h[0] && h[1]).length;
  const waiting = hearts.some((h) => h[0] && !h[1]);
  const next = hearts.findIndex((h) => !h[0]);
  const complete = full === DEMO_HEARTS;

  const tap = (index: number) => {
    if (hearts[index]?.[0]) return;
    haptics.punch();
    audio.play('half');
    setHearts((list) => list.map((h, i) => (i === index ? ([true, h[1]] as const) : h)));
    // Karşı taraf (örnek) kısa bir süre sonra kendi yarısını basar.
    timers.current.push(
      setTimeout(() => {
        filled.current += 1;
        const done = filled.current === DEMO_HEARTS;
        setHearts((list) => list.map((h, i) => (i === index ? ([h[0], true] as const) : h)));
        audio.play(done ? 'win' : 'full');
        if (done) {
          haptics.success();
          onDone();
        }
      }, 750),
    );
  };

  const hint = complete ? t('welcome.demo.done') : waiting ? t('welcome.demo.half', { name: t('demo.partner') }) : full > 0 ? t('welcome.demo.again') : t('welcome.demo.tap');
  const size = Math.min(s(76), (width - s(40) - spacing.md * (DEMO_HEARTS - 1)) / DEMO_HEARTS);
  return (
    <View style={{ width, backgroundColor: palette.card, borderRadius: radius.card, padding: s(20), gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
        <View style={{ flex: 1, gap: s(6) }}>
          <Tag text={t('welcome.demo.tag')} color={palette.onCard} />
          <AppText variant="title" color={palette.onCard} style={{ fontFamily: fonts.black }}>
            {t('welcome.demo.card')}
          </AppText>
        </View>
        <AppText variant="counter" color={palette.onCard}>
          {full}/{DEMO_HEARTS}
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.md }}>
        {hearts.map((halves, index) => (
          <PressableScale key={index} onPress={() => tap(index)} feedback={false} accessibilityLabel={t('card.a11y.slot', { n: index + 1 })} testID={`demo-heart-${index}`}>
            <Stamp shape="heart" size={size} state={index === next ? 'next' : 'empty'} fill={palette.bg} ink={palette.onCard} number={index + 1} halves={halves} halfColors={palette.halves ?? undefined} />
          </PressableScale>
        ))}
      </View>
      <View style={{ borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: palette.onCard, opacity: 0.5 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: s(46) }}>
        <Icon name={complete ? 'gift' : 'heart'} color={palette.onCard} size={22} />
        <AppText variant="bodyBold" color={palette.onCard} style={{ flex: 1 }} accessibilityLiveRegion="polite">
          {hint}
        </AppText>
      </View>
    </View>
  );
}

/** Tanıtım olduğunu söyleyen üst şerit: "Tanıtım · 1/2", ilerleme çizgileri ve geç/geri. */
function IntroBar({ step, action, onAction, actionId }: { step: 1 | 2; action: string; onAction: () => void; actionId: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: HIT }}>
        <Label>{t('welcome.step', { n: step, total: 2 })}</Label>
        <PressableScale onPress={onAction} accessibilityLabel={action} testID={actionId} hitSlop={12}>
          <AppText variant="bodyBold" color={colors.muted}>
            {action}
          </AppText>
        </PressableScale>
      </View>
      <View style={{ flexDirection: 'row', gap: s(6) }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {[1, 2].map((n) => (
          <View key={n} style={{ flex: 1, height: s(4), borderRadius: s(2), backgroundColor: n <= step ? colors.primary : colors.line }} />
        ))}
      </View>
    </View>
  );
}

export function WelcomeScreen() {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const showAll = useSettings((x) => x.showAllPacks);
  const [step, setStep] = useState<'demo' | 'who'>('demo');
  const [tried, setTried] = useState(false);
  const locale = { region: deviceRegion(), language };
  const today = localDayKey();
  const valentine = valentineSeason(today);
  // Ramazan seçeneği yalnızca paketin listelendiği bölgelerde görünür.
  const options = OPTIONS.filter((o) => o.intent !== 'ramadan' || showAll || packMatchesLocale('ramadan', locale));

  const choose = (intent: Intent | null) => {
    useSettings.getState().set({ onboarded: true, intent });
    track('onboarding_done', { intent: intent ?? 'skip' });
    replace(intent ? `/new?template=${templateForIntent(intent, today)}&first=1` : '/');
  };

  const next = (step: 'demo_next' | 'demo_skip') => {
    track('onboarding_step', { step });
    setStep('who');
  };

  const haveCode = () => {
    useSettings.getState().set({ onboarded: true });
    track('onboarding_step', { step: 'code' });
    replace('/k');
  };

  if (step === 'demo') {
    return (
      <Screen scroll>
        <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
          <IntroBar step={1} action={t('welcome.demo.skip')} onAction={() => next('demo_skip')} actionId="welcome-skip-demo" />
          <View style={{ gap: spacing.sm }}>
            <AppText variant="display" accessibilityRole="header">
              {t('welcome.demo.title', { app: APP_NAME })}
            </AppText>
            <AppText variant="body" color={colors.muted}>
              {t('welcome.demo.body')}
            </AppText>
          </View>
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <DemoCard
              onDone={() => {
                setTried(true);
                track('onboarding_step', { step: 'demo_done' });
              }}
            />
            <AppText variant="caption" color={colors.muted} style={{ textAlign: 'center' }}>
              {t('welcome.demo.note')}
            </AppText>
          </View>
          <View style={{ gap: spacing.sm }}>
            <BigButton label={t('welcome.demo.next')} onPress={() => next('demo_next')} tone={tried ? 'primary' : 'secondary'} testID="welcome-next" />
            <BigButton label={t('welcome.code')} icon="key" tone="ghost" compact onPress={haveCode} testID="welcome-code" />
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <IntroBar step={2} action={t('welcome.back')} onAction={() => setStep('demo')} actionId="welcome-back" />
        <View style={{ gap: spacing.sm }}>
          <AppText variant="display" accessibilityRole="header">
            {t('welcome.title')}
          </AppText>
          <AppText variant="body" color={colors.muted}>
            {t('welcome.body')}
          </AppText>
        </View>
        <View style={{ gap: spacing.sm }}>
          {options.map((option) => {
            const hero = option.intent === 'partner';
            const tone = hero ? palettes.valentine : null;
            return (
              <PressableScale key={option.intent} onPress={() => choose(option.intent)} accessibilityLabel={t(option.label)} accessibilityHint={t(option.hint)} testID={`intent-${option.intent}`}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    minHeight: HIT + s(16),
                    paddingHorizontal: spacing.md,
                    paddingVertical: hero ? spacing.md : spacing.sm,
                    borderRadius: radius.md,
                    backgroundColor: tone ? tone.card : colors.surface,
                    borderWidth: 1,
                    borderColor: tone ? tone.card : colors.line,
                  }}
                >
                  <Icon name={option.icon} color={tone ? tone.onCard : colors.primary} filled={hero} size={hero ? 30 : 24} />
                  <View style={{ flex: 1, gap: s(2) }}>
                    {hero && valentine ? <Tag text={t('welcome.partner.tag')} color={tone?.onCard} /> : null}
                    <AppText variant="heading" color={tone ? tone.onCard : colors.ink}>
                      {t(option.label)}
                    </AppText>
                    <AppText variant="caption" color={tone ? tone.onCard : colors.muted}>
                      {t(hero && valentine ? 'welcome.partner.valentine' : option.hint)}
                    </AppText>
                  </View>
                  <Icon name="chevron" color={tone ? tone.onCard : colors.muted} size={18} />
                </View>
              </PressableScale>
            );
          })}
        </View>
        <View style={{ gap: spacing.xs }}>
          <BigButton label={t('welcome.code')} icon="key" tone="ghost" compact onPress={haveCode} testID="welcome-code" />
          <BigButton label={t('welcome.skip')} tone="ghost" compact onPress={() => choose(null)} testID="intent-skip" />
        </View>
      </View>
    </Screen>
  );
}
