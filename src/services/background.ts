/**
 * Arka plan bildirimi görevi: uygulama arka plandayken ortak kartta bir şey değişince gelen
 * bildirim uygulamayı kısaca uyandırır; kartlar yeniden çekilir ve widget yenilenir.
 *
 * Sınırlar (sistemin kuralları): kullanıcı uygulamayı elle kapattıysa iOS uyandırmaz; sık
 * gelen bildirimlerde sistem bazılarını atlayabilir. O durumda widget uygulama açılınca yenilenir.
 *
 * Görev modül kapsamında tanımlanır ve giriş dosyasından (index.ts) yüklenir: sistem uygulamayı
 * arka planda başlattığında ekranlar çizilmeden önce hazır olmalıdır.
 */
const TASK = 'ikimo-background-notification';

try {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager');
  const Notifications = require('expo-notifications') as typeof import('expo-notifications');
  /* eslint-enable @typescript-eslint/no-require-imports */

  TaskManager.defineTask(TASK, async () => {
    try {
      /* eslint-disable @typescript-eslint/no-require-imports */
      const { refreshCards } = require('@/store/cards') as typeof import('@/store/cards');
      const { syncWidgets } = require('@/services/widgets') as typeof import('@/services/widgets');
      /* eslint-enable @typescript-eslint/no-require-imports */
      await refreshCards();
      // Abonelik 300 ms bekler; sistem uygulamayı ondan önce uyutabilir.
      syncWidgets();
      return Notifications.BackgroundNotificationTaskResult.NewData;
    } catch {
      return Notifications.BackgroundNotificationTaskResult.Failed;
    }
  });
  void Notifications.registerTaskAsync(TASK).catch(() => undefined);
} catch {
  // Yerel modül yok (jest, eski derleme): arka plan yenilemesi olmaz, uygulama aynı çalışır.
}

export {};
