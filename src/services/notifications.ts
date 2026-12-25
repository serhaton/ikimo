/**
 * Bildirimler (expo-notifications).
 *
 *  - İzin ilk açılışta istenmez: ortak kartta ilk damgadan sonra uygulamanın kendi açıklaması
 *    gösterilir, sonra sistem penceresi açılır (ders A-14).
 *  - Cihaz jetonu yalnızca giriş yapmış kullanıcı için `device_tokens` tablosuna yazılır.
 *    Gönderim sunucudandır (supabase/functions/notify, remind).
 *  - Girişsiz kullanıcıya yalnızca yerel hatırlatma kurulabilir (isteğe bağlı, kart başına).
 *  - Uygulama öne gelince ve bildirim öndeyken gelince kartlar ve widget yenilenir; arka
 *    plandayken gelen bildirim için bkz. `background.ts`.
 */
import * as Application from 'expo-application';
import { router, type Href } from 'expo-router';
import { AppState, Platform } from 'react-native';

import { SCREENSHOT_MODE } from '@/config';
import { reminderPlan } from '@/core/reminders';
import { localDayKey } from '@/core/weekly';
import { t } from '@/i18n';
import { refreshCards, useCards } from '@/store/cards';
import { useSettings } from '@/store/settings';

import { registerDevice, unregisterDevice } from './account';
import { currentUser } from './auth';

type Lib = typeof import('expo-notifications');

let cached: Lib | null | undefined;
function lib(): Lib | null {
  if (cached !== undefined) return cached;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('expo-notifications') as Lib;
  } catch {
    cached = null;
  }
  return cached;
}

async function deviceId(): Promise<string> {
  try {
    const id = Platform.OS === 'android' ? Application.getAndroidId() : await Application.getIosIdForVendorAsync();
    if (id) return id;
  } catch {
    // aşağıdaki yedeğe düş
  }
  return useSettings.getState().deviceUserId;
}

/**
 * Bildirimin adresi (ikimo://card/<id>). iOS'ta uzaktan gelen bildirimde expo-notifications
 * `data`yı yükün `body` alanından okur; eski sunucu sürümü adresi en üste koyuyordu, o da
 * tetikleyicinin ham yükünden okunur.
 */
function urlOf(request: { content: { data?: unknown }; trigger?: unknown }): string | null {
  const fromData = (request.content.data as { url?: unknown } | null | undefined)?.url;
  if (typeof fromData === 'string') return fromData;
  const payload = (request.trigger as { payload?: { url?: unknown; body?: { url?: unknown } } } | null | undefined)?.payload;
  const raw = payload?.url ?? payload?.body?.url;
  return typeof raw === 'string' ? raw : null;
}

/** Bildirimdeki adresi açar. */
function open(request: { content: { data?: unknown }; trigger?: unknown }): void {
  const url = urlOf(request);
  if (!url) return;
  const match = /card\/([0-9A-Za-z-]+)/.exec(url);
  if (match) router.push(`/card/${match[1]}` as Href);
}

let started = false;

export const notifications = {
  /** Açılışta bir kez: dinleyiciler ve Android kanalları. İzin İSTEMEZ. */
  start(): void {
    const n = lib();
    if (!n || started || SCREENSHOT_MODE) return;
    started = true;
    n.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
    if (Platform.OS === 'android') {
      void n.setNotificationChannelAsync('default', { name: t('notify.channel.default'), importance: n.AndroidImportance.DEFAULT });
      // Sessiz saatlerde gelenler: ses ve titreşim yok.
      void n.setNotificationChannelAsync('quiet', { name: t('notify.channel.quiet'), importance: n.AndroidImportance.LOW });
    }
    // Yerel hatırlatmalar kartlarla birlikte güncellenir; gün değişmiş olabilir diye öne gelince de.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const sync = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void notifications.syncReminders(), 1000);
    };
    useCards.subscribe(sync);
    AppState.addEventListener('change', (state) => state === 'active' && sync());
    sync();
    // Uygulama öndeyken bildirim geldi: kartlar (ve onlarla birlikte widget) yenilenir.
    n.addNotificationReceivedListener(() => void refreshCards());
    n.addNotificationResponseReceivedListener((response) => open(response.notification.request));
    try {
      const last = n.getLastNotificationResponse();
      if (last) setTimeout(() => open(last.notification.request), 400);
    } catch {
      // yok say
    }
  },

  async granted(): Promise<boolean> {
    try {
      return (await lib()?.getPermissionsAsync())?.granted ?? false;
    } catch {
      return false;
    }
  },

  /** Sistem izin penceresini açar (uygulamanın açıklamasından SONRA çağrılır). */
  async request(): Promise<boolean> {
    const n = lib();
    useSettings.getState().set({ notifyAsked: true });
    if (!n) return false;
    try {
      const result = await n.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
      if (result.granted) await notifications.registerToken();
      return result.granted;
    } catch {
      return false;
    }
  },

  /** İzin verilmişse ve giriş yapılmışsa cihaz jetonunu hesaba yazar. */
  async registerToken(): Promise<void> {
    const n = lib();
    const user = currentUser();
    if (!n || !user || !(await notifications.granted())) return;
    try {
      const token = await n.getDevicePushTokenAsync();
      if (typeof token.data === 'string') await registerDevice(user.id, await deviceId(), token.data);
    } catch {
      // Jeton alınamadı (simülatör, FCM dosyası yok): uygulama bildirimsiz çalışır.
    }
  },

  async unregisterToken(userId: string): Promise<void> {
    try {
      await unregisterDevice(userId, await deviceId());
    } catch {
      // yok say
    }
  },

  /**
   * Kartın başladığı gün sabah 9'da tek seferlik yerel bildirim (cihazdaki kartlar; hesaptaki
   * kartlarda bildirimi sunucu gönderir). `day` null ise kaldırır. İzin İSTEMEZ.
   */
  async setStartReminder(cardId: string, title: string, day: string | null): Promise<boolean> {
    const n = lib();
    const identifier = `start-${cardId}`;
    try {
      await n?.cancelScheduledNotificationAsync(identifier);
    } catch {
      // yok say
    }
    if (day === null || !n) return day === null;
    const [y, m, d] = day.split('-').map(Number);
    const date = new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1, 9, 0, 0);
    if (date.getTime() <= Date.now() || !(await notifications.granted())) return false;
    try {
      await n.scheduleNotificationAsync({
        identifier,
        content: { title: t('notify.start.title'), body: t('notify.start.body', { card: title }), data: { url: `ikimo://card/${cardId}` } },
        trigger: { type: n.SchedulableTriggerInputTypes.DATE, date },
      });
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Kart için her gün aynı saatte yerel hatırlatma (girişsiz kullanım). `hour` null ise kaldırır.
   * Kart henüz başlamadıysa ilk hatırlatma başladığı gün gelir (bkz. core/reminders.ts).
   */
  async setLocalReminder(cardId: string, hour: number | null): Promise<boolean> {
    if (hour !== null && !(await notifications.granted()) && !(await notifications.request())) return false;
    const { localReminders, set } = useSettings.getState();
    const next = { ...localReminders };
    if (hour === null) delete next[cardId];
    else next[cardId] = hour;
    set({ localReminders: next });
    await notifications.syncReminders();
    return true;
  },

  /**
   * Kurulu yerel hatırlatmaları kartların durumuna eşitler: başlamamış, dolmuş, arşivlenmiş ya da
   * silinmiş kart için bekleyen hatırlatma kalmaz. Açılışta ve kartlar değişince çalışır. İzin
   * İSTEMEZ. Aynı anda tek eşitleme yürür; bu sırada gelen istek bir tur daha döndürür.
   */
  syncReminders(): Promise<void> {
    syncAgain = true;
    syncing ??= (async () => {
      while (syncAgain) {
        syncAgain = false;
        await syncOnce().catch(() => undefined);
      }
    })().finally(() => {
      syncing = null;
    });
    return syncing;
  },
};

let syncing: Promise<void> | null = null;
let syncAgain = false;
/** Bu açılışta kurulan hatırlatmalar: kimlik → içeriğin özeti (değişmeyen yeniden kurulmaz). */
const scheduled = new Map<string, string>();

async function syncOnce(): Promise<void> {
  const n = lib();
  const { bundles, loaded } = useCards.getState();
  if (!n || !loaded || SCREENSHOT_MODE) return;
  const today = localDayKey();
  const wanted = new Map<string, { cardId: string; title: string; hour: number; day: string | null }>();
  for (const [cardId, hour] of Object.entries(useSettings.getState().localReminders)) {
    const bundle = bundles[cardId];
    if (!bundle) continue;
    const plan = reminderPlan(bundle, today);
    const { title } = bundle.card;
    if (plan.type === 'daily') wanted.set(`local-${cardId}`, { cardId, title, hour, day: null });
    if (plan.type === 'days') plan.days.forEach((day, i) => wanted.set(`local-${cardId}-${i}`, { cardId, title, hour, day }));
  }
  for (const { identifier } of await n.getAllScheduledNotificationsAsync()) {
    const stale = identifier.startsWith('local-') ? !wanted.has(identifier) : identifier.startsWith('start-') && !bundles[identifier.slice('start-'.length)];
    if (!stale) continue;
    await n.cancelScheduledNotificationAsync(identifier);
    scheduled.delete(identifier);
  }
  for (const [identifier, { cardId, title, hour, day }] of wanted) {
    const signature = JSON.stringify([title, hour, day]);
    if (scheduled.get(identifier) === signature) continue;
    const [y, m, d] = (day ?? '').split('-').map(Number);
    await n.scheduleNotificationAsync({
      identifier,
      content: { title: t('notify.local.title'), body: t('notify.local.body', { card: title }), data: { url: `ikimo://card/${cardId}` } },
      trigger: day === null ? { type: n.SchedulableTriggerInputTypes.DAILY, hour, minute: 0 } : { type: n.SchedulableTriggerInputTypes.DATE, date: new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1, hour) },
    });
    scheduled.set(identifier, signature);
  }
}
