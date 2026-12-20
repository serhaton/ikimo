/**
 * Ikimo Plus: aylık ya da yıllık abonelik. Fiyat, süre ve yenileme koşulları düğmenin hemen
 * yanında yazar; kullanım koşulları ve gizlilik bağlantıları ile "Satın alımları geri yükle"
 * bu ekrandadır (mağaza kuralı).
 */
import { View } from 'react-native';

import { Group, Label, Notice, Row } from '@/components/common';
import { PlanCompare, tierOf } from '@/components/common/Plans';
import { AppText, BigButton, Header, Icon, Screen } from '@/components/ui';
import { yearlySavingPercent } from '@/data/products';
import { useTranslation } from '@/i18n';
import { links, openLink } from '@/services/links';
import { useEntitlements, useStore } from '@/services/store';
import { spacing, useTheme } from '@/theme';

import { go } from './actions';
import { usePurchase } from './PacksScreen';

export function PlusScreen() {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const entitlements = useEntitlements();
  const prices = useStore((x) => x.prices);
  const settled = useStore((x) => x.settled);
  const { busy, purchase, restoreAll } = usePurchase();
  const monthly = prices['plus.monthly'];
  const yearly = prices['plus.yearly'];
  const saving = yearlySavingPercent(monthly?.amount, yearly?.amount);

  return (
    <Screen scroll>
      <Header title={t('plus.title')} />
      <View style={{ gap: spacing.lg }}>
        <View style={{ gap: spacing.sm }}>
          <Icon name="crown" color={colors.primary} size={40} />
          <AppText variant="title" accessibilityRole="header">
            {t('plus.headline')}
          </AppText>
        </View>
        <View style={{ gap: spacing.sm }}>
          <Label>{t('plans.title')}</Label>
          <PlanCompare current={tierOf(entitlements)} />
          <AppText variant="caption" color={colors.muted}>
            {t('plus.packsNote')}
          </AppText>
        </View>

        {entitlements.plus ? (
          <Notice text={t('plus.active')} icon="check" tone={colors.primary} />
        ) : (
          <View style={{ gap: spacing.sm }}>
            <BigButton label={t('plus.yearly')} sublabel={yearly ? `${t('plus.perYear', { price: yearly.display })}${saving ? ` · ${t('plus.save', { n: saving })}` : ''}` : undefined} disabled={!yearly} busy={busy === 'plus.yearly'} onPress={() => void purchase('plus.yearly')} testID="buy-yearly" />
            <BigButton label={t('plus.monthly')} sublabel={monthly ? t('plus.perMonth', { price: monthly.display }) : undefined} tone="secondary" disabled={!monthly} busy={busy === 'plus.monthly'} onPress={() => void purchase('plus.monthly')} testID="buy-monthly" />
            {(!monthly || !yearly) && settled ? <Notice text={t('store.unavailable')} /> : null}
          </View>
        )}
        <AppText variant="caption" color={colors.muted}>
          {t('plus.legal')}
        </AppText>
        <Group>
          <Row icon="gift" title={t('plans.seePacks')} onPress={() => go('/packs')} testID="plus-packs" />
          <Row icon="undo" title={t('store.restore')} onPress={() => void restoreAll()} testID="restore" />
          <Row icon="settings" title={t('settings.manage')} onPress={() => openLink(links.manageSubscriptions())} />
          <Row icon="doc" title={t('settings.terms')} onPress={() => openLink(links.terms(language))} />
          <Row icon="shield" title={t('settings.privacy')} onPress={() => openLink(links.privacy(language))} />
        </Group>
      </View>
    </Screen>
  );
}
