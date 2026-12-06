/**
 * Uygulamanın kendi soru penceresi (onay, açıklama, ebeveyn kapısı). Kök yerleşimde tek bir
 * <PromptHost> durur; kod `await ask({...})` ile sorar. Aynı anda tek pencere açık olur:
 * puanlama isteği gibi sistem pencereleri bununla çakışmasın diye `promptVisible()` sorulur.
 */
import { create } from 'zustand';

import type { IconName } from '@/components/ui';

export interface PromptOptions {
  title: string;
  body?: string;
  icon?: IconName;
  confirm: string;
  cancel?: string;
  danger?: boolean;
  /** Yanıt yazılacak alan (ebeveyn kapısı, kod). */
  input?: { placeholder?: string; numeric?: boolean };
}

export interface PromptAnswer {
  ok: boolean;
  text: string;
}

interface PromptState {
  current: (PromptOptions & { id: number; resolve: (answer: PromptAnswer) => void }) | null;
}

let sequence = 0;

export const usePrompt = create<PromptState>(() => ({ current: null }));

export function ask(options: PromptOptions): Promise<PromptAnswer> {
  return new Promise((resolve) => {
    // Açık bir pencere varsa önce o kapanır (yanıtı "hayır").
    usePrompt.getState().current?.resolve({ ok: false, text: '' });
    usePrompt.setState({ current: { ...options, id: ++sequence, resolve } });
  });
}

export async function confirm(options: PromptOptions): Promise<boolean> {
  return (await ask(options)).ok;
}

export function answerPrompt(answer: PromptAnswer): void {
  const { current } = usePrompt.getState();
  usePrompt.setState({ current: null });
  current?.resolve(answer);
}

export function promptVisible(): boolean {
  return usePrompt.getState().current !== null;
}
