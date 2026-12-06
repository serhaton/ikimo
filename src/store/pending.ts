/**
 * Giriş ekranından geçerken bekleyen iş. Ortak kart önce hazırlanır; giriş kart gönderilmeden
 * hemen önce istenir. Giriş bitince bekleyen taslak hesapta oluşturulur.
 */
import { create } from 'zustand';

import type { CardDraft } from '@/services/data/types';

interface PendingState {
  draft: CardDraft | null;
}

export const usePending = create<PendingState>(() => ({ draft: null }));

export const setPendingDraft = (draft: CardDraft | null) => usePending.setState({ draft });
