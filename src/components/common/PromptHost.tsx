/** Soru penceresinin tek çizildiği yer (kök yerleşim). Bkz. store/prompt.ts. */
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, BigButton, Icon, Sheet } from '@/components/ui';
import { answerPrompt, usePrompt } from '@/store/prompt';
import { spacing, useTheme } from '@/theme';

import { Field } from './index';

export function PromptHost() {
  const current = usePrompt((s) => s.current);
  // Her soru kendi durumuyla çizilir (yazılan yanıt bir sonrakine taşmaz).
  return current ? <Prompt key={current.id} current={current} /> : null;
}

function Prompt({ current }: { current: NonNullable<ReturnType<typeof usePrompt.getState>['current']> }) {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  return (
    <Sheet onDismiss={current.cancel ? () => answerPrompt({ ok: false, text: '' }) : undefined} testID="prompt">
      {current.icon ? (
        <View style={{ alignItems: 'center' }}>
          <Icon name={current.icon} color={colors.primary} size={34} />
        </View>
      ) : null}
      <AppText variant="heading" center accessibilityRole="header">
        {current.title}
      </AppText>
      {current.body ? (
        <AppText variant="body" color={colors.muted} center>
          {current.body}
        </AppText>
      ) : null}
      {current.input ? (
        <Field value={text} onChangeText={setText} placeholder={current.input.placeholder} keyboardType={current.input.numeric ? 'number-pad' : 'default'} autoFocus mono testID="prompt-input" />
      ) : null}
      <View style={{ gap: spacing.sm }}>
        <BigButton label={current.confirm} tone={current.danger ? 'danger' : 'primary'} onPress={() => answerPrompt({ ok: true, text })} testID="prompt-confirm" />
        {current.cancel ? <BigButton label={current.cancel} tone="ghost" compact onPress={() => answerPrompt({ ok: false, text: '' })} testID="prompt-cancel" /> : null}
      </View>
    </Sheet>
  );
}
