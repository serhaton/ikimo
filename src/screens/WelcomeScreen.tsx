/**
 * İlk açılış: tek soru, "Ne için geldin?". Giriş istemez. Cevaba göre ilk kart hazır gelir;
 * ortak bir seçenekte kart önce hazırlanır, giriş kart gönderilmeden hemen önce istenir.
 */
import { View } from 'react-native';

import { Label } from '@/components/common';
import { AppText, BigButton, Icon, PressableScale, Screen, type IconName } from '@/components/ui';
import { APP_NAME } from '@/config';
import { packMatchesLocale } from '@/core/seasons';
import { INTENT_TEMPLATE } from '@/data/templates';
import { deviceRegion, useTranslation, type TranslationKey } from '@/i18n';
import { useSettings, type Intent } from '@/store/settings';
import { HIT, radius, s, spacing, useTheme } from '@/theme';

import { replace } from './actions';

const OPTIONS: readonly { intent: Intent; icon: IconName; label: TranslationKey }[] = [
  { intent: 'partner', icon: 'heart', label: 'welcome.partner' },
  { intent: 'roommates', icon: 'people', label: 'welcome.roommates' },
  { intent: 'family', icon: 'person', label: 'welcome.family' },
  { intent: 'goals', icon: 'bolt', label: 'welcome.goals' },
  { intent: 'ramadan', icon: 'moon', label: 'welcome.ramadan' },
  { intent: 'newyear', icon: 'calendar', label: 'welcome.newyear' },
];

export function WelcomeScreen() {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const showAll = useSettings((x) => x.showAllPacks);
  const locale = { region: deviceRegion(), language };
  // Ramazan seçeneği yalnızca paketin listelendiği bölgelerde görünür.
  const options = OPTIONS.filter((o) => o.intent !== 'ramadan' || showAll || packMatchesLocale('ramadan', locale));

  const choose = (intent: Intent | null) => {
    useSettings.getState().set({ onboarded: true, intent });
    replace(intent ? `/new?template=${INTENT_TEMPLATE[intent]}&first=1` : '/');
  };

  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg, paddingTop: spacing.xl }}>
        <View style={{ gap: spacing.sm }}>
          <Label>{APP_NAME}</Label>
          <AppText variant="display" accessibilityRole="header">
            {t('welcome.title')}
          </AppText>
          <AppText variant="body" color={colors.muted}>
            {t('welcome.body')}
          </AppText>
        </View>
        <View style={{ gap: spacing.sm }}>
          {options.map((option) => (
            <PressableScale key={option.intent} onPress={() => choose(option.intent)} accessibilityLabel={t(option.label)} testID={`intent-${option.intent}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: HIT + s(12), paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
                <Icon name={option.icon} color={colors.primary} />
                <AppText variant="heading" style={{ flex: 1 }}>
                  {t(option.label)}
                </AppText>
                <Icon name="chevron" color={colors.muted} size={18} />
              </View>
            </PressableScale>
          ))}
        </View>
        <BigButton label={t('welcome.skip')} tone="ghost" compact onPress={() => choose(null)} testID="intent-skip" />
      </View>
    </Screen>
  );
}
