/**
 * Ölçüm (analytics): insanların uygulamada nerede takıldığını anlamak için adsız olaylar.
 * Ekranlar ve servisler ölçüm kütüphanesini doğrudan çağırmaz; yalnızca buradaki `track`
 * kullanılır. Olay adları tek yerde durur; arkadaki sağlayıcı değişse de uygulama kodu değişmez.
 *
 * Sağlayıcı `setAnalyticsBackend` ile bağlanır. Bağlı değilse olaylar yok sayılır: testlerde ve
 * sağlayıcısız derlemelerde hiçbir şey gönderilmez. Ölçüm uygulamayı asla bozmamalı: hatalar yutulur.
 *
 * Kişisel veri gönderilmez: ad, e-posta, kart adı, ödül metni, davet kodu, kart ya da kullanıcı
 * kimliği yok. Yalnızca hazır şablon kimlikleri, kural adları ve sayılar gider.
 */

/** Olaylar ve taşıdıkları değerler. Adlar küçük harf ve alt çizgi, en çok 40 karakter. */
export interface AnalyticsEvents {
  /** Tanıtım: `demo_done` örnek kart dolduruldu, `demo_next` ikinci adıma geçildi, `code` davet koduyla devam. */
  onboarding_step: { step: 'demo_done' | 'demo_next' | 'demo_skip' | 'code' };
  /** Tanıtım bitti. `intent`: seçilen seçenek ya da `skip`. */
  onboarding_done: { intent: string };
  /** Kart oluşturuldu. `home`: cihazda mı hesapta mı; `demo`: demo eşli mi. */
  card_create: { rule: string; kind: string; theme: string; slots: number; home: 'device' | 'account'; demo: boolean };
  /** Damga vuruldu. */
  stamp: { rule: string; theme: string };
  /** Davet kodu üretildi / davetle karta katılındı. */
  invite_create: { rule: string };
  invite_join: { ok: boolean };
  /** Paket ekranı açıldı. */
  pack_view: { pack: string };
  intro_open: Record<string, never>;
  intro_close: { page: number };
  /** Satın alma denemesi ve sonucu. */
  purchase: { product: string; status: string };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

export interface AnalyticsBackend {
  log(event: string, params: Record<string, string | number>): void | Promise<void>;
  screen(name: string): void | Promise<void>;
}

let backend: AnalyticsBackend | null = null;

export function setAnalyticsBackend(next: AnalyticsBackend | null): void {
  backend = next;
}

function safely(run: (backend: AnalyticsBackend) => void | Promise<void>): void {
  if (!backend) return;
  try {
    void Promise.resolve(run(backend)).catch(() => undefined);
  } catch {
    // Ölçüm hatası uygulamayı etkilemez.
  }
}

export function track<E extends AnalyticsEvent>(event: E, params: AnalyticsEvents[E]): void {
  safely((b) => {
    const flat: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(params)) {
      flat[key] = typeof value === 'boolean' ? (value ? 1 : 0) : (value as string | number);
    }
    return b.log(event, flat);
  });
}

/** Ekran adı rota kalıbıdır (`card/[id]`); gerçek kimlik taşımaz. */
export function trackScreen(name: string): void {
  safely((b) => b.screen(name));
}
