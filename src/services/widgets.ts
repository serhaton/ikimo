/**
 * Widget eşitlemesi: kartlar ya da ayarlar değişince özet yeniden hesaplanır ve paylaşılan
 * alana yazılır. Widget konum, ağ ya da hesap yapamaz; yalnızca buradan yazılanı çizer.
 *
 * Yerel modül yoksa (jest, widget'sız eski bir derleme, web) hiçbir şey yapmaz.
 */
import { AppState, Platform } from 'react-native';

import { clockIn, iftarSchedule } from '@/core/iftar';
import { getLanguage } from '@/i18n';
import { allCards, meFor, useCards } from '@/store/cards';
import { useSettings } from '@/store/settings';
import { widgetStrings } from '@/widgets/strings';
import { buildWidgetProps, type WidgetInput, type WidgetProps } from '@/widgets/summary';

import { seasonsData } from './account';
import { currentIftar } from './iftar';
import { readJson, writeJson } from './storage';

type WidgetHandle = {
  updateSnapshot(props: WidgetProps): void;
  updateTimeline(entries: { date: Date; props: WidgetProps }[]): void;
  setConfigurationParameterEnum?(name: string, options: { name: string; value: string; subtitle?: string }[]): void;
};

const DEBOUNCE_MS = 300;
const HOUR = 60 * 60 * 1000;
/** Zaman çizelgesi bu kadar ileriye yazılır; uygulama her açılışta yeniden yazar. */
const TIMELINE_HOURS = 24;

let handles: { card: WidgetHandle | null; lock: WidgetHandle | null } | null | undefined;

/** Widget nesneleri ilk kullanımda yüklenir; yerel modül yoksa `null` kalır ve bir daha denenmez. */
function load(): { card: WidgetHandle | null; lock: WidgetHandle | null } | null {
  if (handles !== undefined) return handles;
  handles = null;
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return handles;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const card = (require('@/widgets/IkimoCard').default ?? null) as WidgetHandle | null;
    const lock = Platform.OS === 'ios' ? ((require('@/widgets/IkimoLock').default ?? null) as WidgetHandle | null) : null;
    /* eslint-enable @typescript-eslint/no-require-imports */
    handles = { card, lock };
  } catch {
    handles = null;
  }
  return handles;
}

/** Hesaplanan iftar vakitleri; sayaç kapalıysa, konum yoksa ya da vakit güvenilir değilse `null`. */
function iftarInput(now: Date): WidgetInput['iftar'] {
  const { iftar, place } = useSettings.getState();
  if (!iftar.enabled || !place) return null;
  const view = currentIftar(now);
  // Ülkede kapalıysa ya da yüksek enlemdeyse uygulama gibi widget da hiçbir vakit göstermez.
  if (view.result.status !== 'ok') return null;
  const { ramadan } = seasonsData();
  const times = iftarSchedule(place, ramadan.firstDay, ramadan.days, iftar, now, view.official);
  if (times.length === 0) return null;
  return { place: place.name, times: times.map((t) => ({ ...t, clock: clockIn(place.timeZone, new Date(t.at)) })) };
}

/**
 * Yerel taraf özetleri UserDefaults'a (özellik listesi) yazar; `null` değer orada yerel bir
 * istisnaya yol açar. Bu yüzden boş alanlar gönderilmeden önce ayıklanır (widget onları "yok" sayar).
 */
function withoutNulls<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (_key, v: unknown) => (v === null ? undefined : v))) as T;
}

function propsAt(now: number, iftar: WidgetInput['iftar']): WidgetProps {
  return withoutNulls(buildWidgetProps({ bundles: allCards(), meFor, pinnedId: useSettings.getState().pinnedCardId, language: getLanguage(), now, iftar }));
}

/** Şimdi + önümüzdeki 24 saatin saat başları + iftar ve yeni yıl anları; içeriği değişmeyen girdiler atılır. */
function timeline(now: number, first: WidgetProps, iftar: WidgetInput['iftar']): { date: Date; props: WidgetProps }[] {
  const end = now + TIMELINE_HOURS * HOUR;
  const instants = new Set<number>();
  for (let t = Math.floor(now / HOUR) * HOUR + HOUR; t <= end; t += HOUR) instants.add(t);
  // Vakit geçince sayaç bir sonraki güne dönsün: anın hemen sonrasına bir girdi.
  for (const t of first.iftar?.times ?? []) if (t.at < end) instants.add(t.at + 1000);
  if (first.newYear && first.newYear.at < end) instants.add(first.newYear.at + 1000);

  const entries = [{ date: new Date(now), props: first }];
  let last = JSON.stringify(first);
  for (const at of [...instants].sort((a, b) => a - b)) {
    const props = propsAt(at, iftar);
    const json = JSON.stringify(props);
    if (json === last) continue;
    last = json;
    entries.push({ date: new Date(at), props });
  }
  return entries;
}

const SYNC_KEY = 'widgets.lastSync';
/** Tanı: widget'a en son ne zaman ve hangi durumda yazıldı (deneme derlemesinde Ayarlar'da görünür). */
export interface WidgetSyncMark { at: number; background: boolean }
export const lastWidgetSync = (): WidgetSyncMark | null => readJson<WidgetSyncMark | null>(SYNC_KEY, null);

/** Aynı içerik bu süre içinde yeniden yazılmaz: arka planda her yenileme sistemin günlük payından düşer. */
const SAME_CONTENT_MS = 10 * 60 * 1000;
let lastWritten: { json: string; at: number } | null = null;
let lastOptions: string | null = null;

/** Özetleri şimdi yazar. Hata olursa sessizce geçer: widget uygulamayı asla düşürmemeli. */
export function syncWidgets(): void {
  const widgets = load();
  if (!widgets) return;
  try {
    const now = new Date();
    const iftar = iftarInput(now);
    const current = propsAt(now.getTime(), iftar);
    const json = JSON.stringify(current);
    if (lastWritten && lastWritten.json === json && now.getTime() - lastWritten.at < SAME_CONTENT_MS) return;
    lastWritten = { json, at: now.getTime() };
    writeJson(SYNC_KEY, { at: now.getTime(), background: AppState.currentState !== 'active' } satisfies WidgetSyncMark);
    if (Platform.OS === 'ios') {
      const entries = timeline(now.getTime(), current, iftar);
      widgets.card?.updateTimeline(entries);
      widgets.lock?.updateTimeline(entries);
      const s = widgetStrings[getLanguage()];
      // Seçenek listesi yalnızca değişince yazılır: her yazış ayrı bir widget yenilemesidir.
      const options = [{ name: s.pinned, value: 'pinned' }, ...current.cards.map((c) => ({ name: c.title, value: c.id }))];
      const optionsJson = JSON.stringify(options);
      if (optionsJson !== lastOptions) {
        lastOptions = optionsJson;
        widgets.card?.setConfigurationParameterEnum?.('card', options);
      }
    } else {
      widgets.card?.updateSnapshot(current);
    }
  } catch {
    // Yerel taraf hazır değil (ör. eski derleme): bir sonraki değişiklikte yeniden denenir.
  }
}

let started = false;
let timer: ReturnType<typeof setTimeout> | null = null;

function schedule(): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    syncWidgets();
  }, DEBOUNCE_MS);
}

/** Bir kez çağrılır: kartlar ya da ayarlar her değiştiğinde (300 ms bekleyerek) widget'ı günceller. */
export function startWidgets(): void {
  if (started) return;
  started = true;
  if (!load()) return;
  useCards.subscribe(schedule);
  useSettings.subscribe(schedule);
  schedule();
}
