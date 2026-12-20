/**
 * Mağaza derlemesinde yalnızca uygulamanın gerçekten kullandığı izin metinleri kalsın.
 *
 * expo-dev-client, geliştirme sunucusunu bulmak için Info.plist'e "yerel ağ" izin metnini ve
 * Bonjour servislerini ekler. Bunlar geliştirme derlemesinde gereklidir; mağaza derlemesinde
 * (EAS profili "development" değilken ya da IKIMO_RELEASE=1 iken) çıkarılır. Böylece
 * Info.plist'te yalnızca "uygulama açıkken konum" ve "izleme" metinleri bulunur.
 *
 * Arka plan kipleri: expo-task-manager "fetch" kipini kendiliğinden ekler, ama uygulama yalnızca
 * bildirimle uyanır ("remote-notification"; src/services/background.ts). Kullanılmayan kip App
 * Review'da sorun çıkarır (Kural 2.5.4), her derlemede çıkarılır.
 */
const { withInfoPlist } = require('expo/config-plugins');

function isStoreBuild() {
  if (process.env.IKIMO_RELEASE === '1') return true;
  const profile = process.env.EAS_BUILD_PROFILE;
  return Boolean(profile) && profile !== 'development';
}

module.exports = function withStorePermissions(config) {
  return withInfoPlist(config, (mod) => {
    const modes = mod.modResults.UIBackgroundModes;
    if (Array.isArray(modes)) mod.modResults.UIBackgroundModes = modes.filter((m) => m !== 'fetch');
    if (isStoreBuild()) {
      delete mod.modResults.NSLocalNetworkUsageDescription;
      delete mod.modResults.NSBonjourServices;
    }
    return mod;
  });
};
