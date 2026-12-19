/**
 * Hazır kart şablonları (iki dilde). Boş kart yerine hazır listeyle başlanır; her şey düzenlenebilir.
 */
import type { CardKind, CompletionRule, ItemKind, ThemeId } from '@/core/types';
import type { Language } from '@/i18n/locale';
import type { CardDraft } from '@/services/data/types';
import type { Intent } from '@/store/settings';

import { valentineSeason } from '@/core/seasons';

import { bingoYear, PACKS } from './packs';

type Text = Record<Language, string>;

/** Kart seçme ekranındaki bölümler (sıra önemlidir). */
export const AUDIENCES = ['couple', 'home', 'self'] as const;
export type Audience = (typeof AUDIENCES)[number];

export interface Template {
  id: string;
  pack: ThemeId;
  kind: CardKind;
  rule: CompletionRule;
  slots: number;
  maxMembers: number;
  title: Text;
  /** Tek satırlık, sade açıklama: kart ne işe yarar? */
  blurb: Text;
  /** Kart seçme ekranındaki bölüm. */
  audience: Audience;
  reward: Text;
  items?: readonly Text[];
  /** İşlerin türü (pair); verilmezse hepsi "birlikte". */
  itemKinds?: readonly ItemKind[];
  /** Ödüllerin açılış günü (ay-gün); yıl kart oluşturulurken eklenir. */
  opensOn?: string;
  /** İşaretleme belirli bir günde başlar: yeni yılın ilk günü ya da sezonun (`seasons` tablosu) ilk günü. */
  starts?: 'newyear' | 'season';
  singleDevice?: boolean;
  ownerRole?: 'owner' | 'approver';
  /** Klasik temadaki kart rengi. */
  color: string;
}

const T = (tr: string, en: string): Text => ({ tr, en });

const BINGO_GOALS: readonly Text[] = [
  T('Yeni bir şehir gör', 'Visit a new city'),
  T('12 kitap oku', 'Read 12 books'),
  T('Yeni bir tarif öğren', 'Learn a new recipe'),
  T('Bir hafta ekransız akşam', 'A week of screen-free evenings'),
  T('10 km yürü', 'Walk 10 km'),
  T('Eski bir dostu ara', 'Call an old friend'),
  T('Gün doğumunu izle', 'Watch a sunrise'),
  T('Bir bitki yetiştir', 'Grow a plant'),
  T('Yeni bir dilde 100 kelime', '100 words in a new language'),
  T('Bir konsere git', 'Go to a concert'),
  T('Bir ay şekersiz', 'A month without sugar'),
  T('Birikime başla', 'Start saving'),
  T('', ''),
  T('Gönüllü ol', 'Volunteer'),
  T('Kamp yap', 'Go camping'),
  T('Bir enstrüman dene', 'Try an instrument'),
  T('Dolabını sadeleştir', 'Declutter your closet'),
  T('Bir müze gez', 'Visit a museum'),
  T('5 km koş', 'Run 5 km'),
  T('El yazısıyla mektup yaz', 'Write a letter by hand'),
  T('Yeni bir spor dene', 'Try a new sport'),
  T('Bir fotoğraf albümü yap', 'Make a photo album'),
  T('Her gün 8 bardak su (30 gün)', '8 glasses of water daily (30 days)'),
  T('Birine sürpriz yap', 'Surprise someone'),
  T('Bir şeyi ilk kez dene', 'Try something for the first time'),
];

const VALENTINE_ITEMS: readonly Text[] = [
  T('Birlikte kahvaltı hazırla', 'Make breakfast together'),
  T('İlk buluştuğunuz yere gidin', 'Go back to where you first met'),
  T('Birbirinize mektup yazın', 'Write each other a letter'),
  T('Telefonsuz bir akşam', 'An evening without phones'),
  T('Birlikte yeni bir tarif', 'Cook a new recipe together'),
  T('Uzun bir yürüyüş', 'A long walk'),
  T('Eski fotoğraflara bakın', 'Look through old photos'),
  T('Film gecesi (seçimi o yapsın)', 'Movie night (their pick)'),
  T('Küçük bir sürpriz hazırla', 'Plan a small surprise'),
  T('Birlikte dans edin', 'Dance together'),
  T('Gün batımını izleyin', 'Watch the sunset'),
  T('Birbirinize üç iltifat', 'Three compliments each'),
  T('Bir oyun oynayın', 'Play a game'),
  T('14 Şubat akşam yemeği', 'Valentine dinner'),
];

export const TEMPLATES: readonly Template[] = [
  // Klasik (ücretsiz)
  { id: 'classic.punch', audience: 'self', blurb: T('Her spordan sonra bir delik. 10 olunca ödül senin.', 'One hole per workout. Fill all 10 and the reward is yours.'), pack: 'classic', kind: 'punch', rule: 'solo', slots: 10, maxMembers: 1, color: '#F6D55C', title: T('10 spor', '10 workouts'), reward: T('Yeni koşu ayakkabısı', 'New running shoes') },
  { id: 'classic.bingo', audience: 'self', blurb: T('25 kareye kendi hedeflerini yaz, yaptıkça işaretle.', 'Write your own goals in 25 squares and mark them off.'), pack: 'classic', kind: 'bingo', rule: 'solo', slots: 25, maxMembers: 1, color: '#9CCBF5', title: T('Bingo', 'Bingo'), reward: T('', ''), items: Array.from({ length: 25 }, () => T('', '')) },
  {
    id: 'classic.pair', audience: 'couple', blurb: T('Birlikte yapacağınız 6 şey. Her kalp ikinizin: ikiniz de basınca dolar.', '6 things to do together. Each heart fills when you both tap.'), pack: 'classic', kind: 'list', rule: 'pair', slots: 6, maxMembers: 2, color: '#F7A8C4', title: T('İkimizin kartı', 'Our card'), reward: T('', ''),
    items: [T('Birlikte kahvaltı', 'Breakfast together'), T('Uzun bir yürüyüş', 'A long walk'), T('Film gecesi', 'Movie night'), T('Yeni bir yer keşfet', 'Explore somewhere new'), T('Birbirine bir iyilik', 'A favour for each other'), T('Telefonsuz akşam', 'A phone-free evening')],
    itemKinds: ['together', 'together', 'together', 'together', 'mutual', 'together'],
  },
  {
    id: 'classic.chores', audience: 'home', blurb: T('Çöp, bulaşık, yemek: kim yaptıysa damgayı vurur, sıra adil döner.', 'Trash, dishes, cooking: whoever does it stamps it, turns stay fair.'), pack: 'classic', kind: 'weekly', rule: 'pool', slots: 3, maxMembers: 2, color: '#C8F03C', title: T('Ev işleri', 'Chores'), reward: T('', ''),
    items: [T('Çöp', 'Trash'), T('Bulaşık', 'Dishes'), T('Yemek', 'Cooking')],
  },
  { id: 'classic.family', audience: 'home', blurb: T('Çocuğun “yaptım” der, sen onaylarsın. Tek telefon yeter.', 'Your child says “done”, you approve. One phone is enough.'), pack: 'classic', kind: 'punch', rule: 'approver', slots: 10, maxMembers: 2, color: '#FF5A36', ownerRole: 'approver', singleDevice: true, title: T('Odamı topladım', 'I tidied my room'), reward: T('Hafta sonu sinema', 'Weekend movie') },
  { id: 'classic.coupon', audience: 'couple', blurb: T('Karşı tarafa 10 kupon ver; kullandıkça sen onayla.', 'Give someone 10 coupons and approve each one they use.'), pack: 'classic', kind: 'coupon', rule: 'approver', slots: 10, maxMembers: 2, color: '#9CCBF5', ownerRole: 'approver', title: T('10 kahvaltı kuponu', '10 breakfast coupons'), reward: T('', '') },
  // Hedefler
  { id: 'goals.gym', audience: 'self', blurb: T('12 antrenman, şimşek damgalarıyla.', '12 workouts with lightning stamps.'), pack: 'goals', kind: 'punch', rule: 'solo', slots: 12, maxMembers: 1, color: '#FF5A36', title: T('12 antrenman', '12 workouts'), reward: T('Kendine bir ödül', 'A treat for yourself') },
  { id: 'goals.books', audience: 'self', blurb: T('Yılda 12 kitap: her kitap bir damga.', '12 books a year: one stamp per book.'), pack: 'goals', kind: 'punch', rule: 'solo', slots: 12, maxMembers: 1, color: '#FF5A36', title: T('12 kitap', '12 books'), reward: T('Yeni bir kitaplık rafı', 'A new bookshelf') },
  { id: 'goals.water', audience: 'self', blurb: T('30 gün boyunca her gün bir damga.', 'One stamp a day for 30 days.'), pack: 'goals', kind: 'punch', rule: 'solo', slots: 30, maxMembers: 1, color: '#FF5A36', title: T('30 gün su', '30 days of water'), reward: T('Yeni matara', 'A new water bottle') },
  // Yılbaşı
  { id: 'newyear.bingo', audience: 'self', blurb: T('Yeni yıl için 25 hazır hedef. Beğenmediğini değiştir, yaptıkça işaretle.', '25 ready-made goals for the new year. Swap any, mark them off as you go.'), pack: 'newyear', kind: 'bingo', rule: 'solo', slots: 25, maxMembers: 1, color: '#9CCBF5', title: T('{year} Bingo', '{year} Bingo'), reward: T('', ''), items: BINGO_GOALS, starts: 'newyear' },
  // 14 Şubat
  { id: 'valentine.fourteen', audience: 'couple', blurb: T('Sevgilinle 14 küçük şey. Yarım kalpler birleşir, ödüller 14 Şubat’ta açılır.', '14 little things with your partner. Half hearts join, rewards open on Feb 14.'), pack: 'valentine', kind: 'list', rule: 'pair', slots: 14, maxMembers: 2, color: '#F7A8C4', title: T("14 Şubat'a 14 şey", '14 things for Valentine’s'), reward: T('', ''), items: VALENTINE_ITEMS, opensOn: '02-14' },
  {
    id: 'valentine.coupons', audience: 'couple', blurb: T('Sevgiline 10 kupon hediye et: kahvaltı, masaj, film seçimi… Kullandıkça sen onayla.', 'Gift your partner 10 coupons: breakfast, a massage, movie pick… Approve each one they use.'),
    pack: 'valentine', kind: 'coupon', rule: 'approver', slots: 10, maxMembers: 2, color: '#F7A8C4', ownerRole: 'approver', title: T('10 aşk kuponu', '10 love coupons'), reward: T('', ''),
  },
  // Ramazan
  { id: 'ramadan.thirty', audience: 'self', blurb: T('30 gün, 30 hilal. İstersen iftara kalan süreyi de gösterir.', '30 days, 30 crescents. Can also show time left until iftar.'), pack: 'ramadan', kind: 'punch', rule: 'solo', slots: 30, maxMembers: 1, color: '#C8F03C', title: T('Ramazan', 'Ramadan'), reward: T('Bayram sabahı', 'Eid morning'), starts: 'season' },
  { id: 'ramadan.family', audience: 'home', blurb: T('Ailece: herkesin kendi satırı, 30 gün.', 'For the family: a row each, 30 days.'), pack: 'ramadan', kind: 'punch', rule: 'rows', slots: 30, maxMembers: 4, color: '#C8F03C', title: T('Ailece Ramazan', 'Ramadan together'), reward: T('', ''), starts: 'season' },
  // Paskalya
  { id: 'easter.countdown', audience: 'self', blurb: T('Paskalya’ya 14 gün, her gün bir yumurta.', '14 days to Easter, one egg a day.'), pack: 'easter', kind: 'punch', rule: 'solo', slots: 14, maxMembers: 1, color: '#F7A8C4', title: T("Paskalya'ya 14 yumurta", '14 eggs to Easter'), reward: T('Yumurta avı', 'Egg hunt'), starts: 'season' },
  { id: 'easter.helper', audience: 'home', blurb: T('Küçük yardımcın “yaptım” der, sen onaylarsın.', 'Your little helper says “done”, you approve.'), pack: 'easter', kind: 'punch', rule: 'approver', slots: 10, maxMembers: 2, color: '#F7A8C4', ownerRole: 'approver', singleDevice: true, title: T('Küçük yardımcı', 'Little helper'), reward: T('Çikolata yumurta', 'A chocolate egg') },
];

export function templateById(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function templatesFor(pack: ThemeId): Template[] {
  return TEMPLATES.filter((t) => t.pack === pack);
}

/** "Kiminle?" yanıtına göre hazır gelen ilk kart. Sevgililer günü döneminde çiftlere 14 Şubat kartı gelir. */
export function templateForIntent(intent: Intent, today: string): string {
  switch (intent) {
    case 'partner':
      return coupleTemplateId(today);
    case 'roommates':
      return 'classic.chores';
    case 'family':
      return 'classic.family';
    case 'goals':
      return 'classic.punch';
    case 'ramadan':
      return 'ramadan.thirty';
    case 'newyear':
      return 'newyear.bingo';
  }
}

/** Çiftler için öne çıkan kart: 14 Şubat döneminde "14 şey", yılın kalanında "İkimizin kartı". */
export function coupleTemplateId(today: string): string {
  return valentineSeason(today) ? 'valentine.fourteen' : 'classic.pair';
}

/** Açılış gününün yılı: bu yıl geçtiyse gelecek yıl. */
function opensOnDate(monthDay: string, now: Date): string {
  const year = now.getFullYear();
  const candidate = `${year}-${monthDay}`;
  const today = `${year}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return candidate >= today ? candidate : `${year + 1}-${monthDay}`;
}

/**
 * Şablondan kart taslağı. `themed`: kullanıcı paketin görünümünü kullanabiliyor mu? Kullanamıyorsa
 * aynı hazır liste klasik görünümle gelir. `seasonStarts`: sezon kartlarının başlangıç günleri
 * (`seasons` tablosundan); verilmezse sezon kartı hemen başlar.
 */
export function draftFromTemplate(template: Template, language: Language, themed: boolean, now = new Date(), seasonStarts: Partial<Record<ThemeId, string>> = {}): CardDraft {
  const theme: ThemeId = themed ? template.pack : 'classic';
  const pair = template.rule === 'pair';
  return {
    kind: template.kind,
    rule: template.rule,
    title: template.title[language].replace('{year}', bingoYear(now)),
    theme,
    stamp: pair ? 'heart' : PACKS[theme].stamp,
    color: template.color,
    slots: template.slots,
    reward: template.reward[language],
    opensOn: template.opensOn ? opensOnDate(template.opensOn, now) : null,
    startsOn: template.starts === 'newyear' ? `${bingoYear(now)}-01-01` : template.starts === 'season' ? (seasonStarts[template.pack] ?? null) : null,
    maxMembers: template.maxMembers,
    centerLabel: template.kind === 'bingo' ? bingoYear(now) : '',
    singleDevice: template.singleDevice ?? false,
    ownerRole: template.ownerRole ?? 'owner',
    items: (template.items ?? []).map((item, index) => ({ title: item[language], kind: template.itemKinds?.[index] ?? 'together' })),
  };
}
