/**
 * Widget metinleri (iki dil). Widget'ın kendi çalışma ortamı uygulamanın çeviri katmanına
 * erişemez: bütün satırlar burada, uygulama tarafında hazırlanıp özetin içine yazılır.
 */
export type WidgetLanguage = 'tr' | 'en';

export const widgetStrings = {
  tr: {
    emptyTitle: 'Henüz kart yok',
    emptyBody: 'Ikimo’yu aç ve ilk kartını oluştur.',
    left: (n: number) => `${n} delik kaldı`,
    complete: 'Kart doldu',
    turn: (what: string) => `Sıra sende: ${what}`,
    slot: (n: number) => `${n}. delik`,
    secret: 'gizli iş',
    half: (name: string) => `${name} az önce bir yarım damga doldurdu`,
    punched: (name: string) => `${name} bir damga vurdu`,
    pending: (name: string) => `${name} onayını bekliyor`,
    someone: 'Karşı taraf',
    iftar: 'İftar',
    verify: 'Yerel takviminle doğrula',
    newYear: 'Yeni yıla',
    pinned: 'Sabitlenen kart',
  },
  en: {
    emptyTitle: 'No cards yet',
    emptyBody: 'Open Ikimo and make your first card.',
    left: (n: number) => (n === 1 ? '1 punch left' : `${n} punches left`),
    complete: 'Card complete',
    turn: (what: string) => `Your turn: ${what}`,
    slot: (n: number) => `punch ${n}`,
    secret: 'secret item',
    half: (name: string) => `${name} just filled half a stamp`,
    punched: (name: string) => `${name} added a stamp`,
    pending: (name: string) => `${name} is waiting for your approval`,
    someone: 'Your partner',
    iftar: 'Iftar',
    verify: 'Verify with your local timetable',
    newYear: 'New Year in',
    pinned: 'Pinned card',
  },
} as const;
