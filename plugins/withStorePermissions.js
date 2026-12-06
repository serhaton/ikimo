/**
 * Mağaza derlemesinde yalnızca uygulamanın gerçekten kullandığı izin metinleri kalsın.
 *
 * expo-dev-client, geliştirme sunucusunu bulmak için Info.plist'e "yerel ağ" izin metnini ve
 * Bonjour servislerini ekler. Bunlar geliştirme derlemesinde gereklidir; mağaza derlemesinde
 * (EAS profili "development" değilken ya da IKIMO_RELEASE=1 iken) çıkarılır. Böylece
 * Info.plist'te yalnızca "uygulama açıkken konum" ve "izleme" metinleri bulunur.
 */
const { withInfoPlist } = require('expo/config-plugins');

function isStoreBuild() {
  if (process.env.IKIMO_RELEASE === '1') return true;
  const profile = process.env.EAS_BUILD_PROFILE;
  return Boolean(profile) && profile !== 'development';
}

module.exports = function withStorePermissions(config) {
  return withInfoPlist(config, (mod) => {
    if (isStoreBuild()) {
      delete mod.modResults.NSLocalNetworkUsageDescription;
      delete mod.modResults.NSBonjourServices;
    }
    return mod;
  });
};
