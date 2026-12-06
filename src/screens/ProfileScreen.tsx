/** Ad ve renk. Girişsizken cihazda durur; girişliyken profile de yazılır. */
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, ColorPicker, Field } from '@/components/common';
import { BigButton, goBack, Header, Screen } from '@/components/ui';
import { useTranslation } from '@/i18n';
import { saveIdentity } from '@/services/session';
import { useSettings } from '@/store/settings';
import { spacing } from '@/theme';

export function ProfileScreen() {
  const { t } = useTranslation();
  const [name, setName] = useState(() => useSettings.getState().name);
  const [color, setColor] = useState(() => useSettings.getState().color);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    await saveIdentity(name, color);
    setBusy(false);
    goBack();
  };
  return (
    <Screen scroll>
      <Header title={t('profile.title')} />
      <View style={{ gap: spacing.lg }}>
        <View style={{ alignItems: 'center' }}>
          <Avatar name={name || '?'} color={color} size={72} />
        </View>
        <Field label={t('profile.name')} value={name} onChangeText={setName} maxLength={40} placeholder={t('profile.name.placeholder')} autoCapitalize="words" testID="profile-name" />
        <ColorPicker label={t('profile.color')} value={color} onChange={setColor} />
        <BigButton label={t('common.save')} onPress={() => void save()} busy={busy} disabled={name.trim() === ''} testID="profile-save" />
      </View>
    </Screen>
  );
}
