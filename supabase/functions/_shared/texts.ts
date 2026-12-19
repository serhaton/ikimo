// Bildirim metinleri (uygulamadaki src/i18n ile aynı üslup). Alıcının diline göre seçilir.
type Lang = 'tr' | 'en';
type Maker = (v: { name: string; card: string }) => { title: string; body: string };

const T: Record<string, Record<Lang, Maker>> = {
  joined: {
    tr: ({ name, card }) => ({ title: `${name} katıldı`, body: `"${card}" artık ikinizin.` }),
    en: ({ name, card }) => ({ title: `${name} joined`, body: `"${card}" is now shared.` }),
  },
  half: {
    tr: ({ name, card }) => ({ title: `${name} yarısını doldurdu`, body: `"${card}": seninki bekliyor.` }),
    en: ({ name, card }) => ({ title: `${name} filled their half`, body: `"${card}": yours is waiting.` }),
  },
  done: {
    tr: ({ name, card }) => ({ title: 'Damga tamamlandı', body: `${name} "${card}" kartında bir damgayı tamamladı.` }),
    en: ({ name, card }) => ({ title: 'Stamp complete', body: `${name} completed a stamp on "${card}".` }),
  },
  punched: {
    tr: ({ name, card }) => ({ title: `${name} bir damga vurdu`, body: `"${card}" kartına bak.` }),
    en: ({ name, card }) => ({ title: `${name} added a stamp`, body: `Take a look at "${card}".` }),
  },
  claimed: {
    tr: ({ name, card }) => ({ title: `${name} "yaptım" dedi`, body: `"${card}": onayını bekliyor.` }),
    en: ({ name, card }) => ({ title: `${name} says it's done`, body: `"${card}": waiting for your approval.` }),
  },
  secret: {
    tr: ({ name, card }) => ({ title: 'Gizli bir iş eklendi', body: `${name} "${card}" kartına gizli bir iş ekledi.` }),
    en: ({ name, card }) => ({ title: 'A secret item was added', body: `${name} added a secret item to "${card}".` }),
  },
  bingo: {
    tr: ({ name, card }) => ({ title: 'Bingo!', body: `${name} "${card}" kartında bir sırayı tamamladı.` }),
    en: ({ name, card }) => ({ title: 'Bingo!', body: `${name} completed a line on "${card}".` }),
  },
  starts: {
    tr: ({ card }) => ({ title: 'Bugün başlıyor', body: `"${card}" kartında işaretleme bugün başlıyor.` }),
    en: ({ card }) => ({ title: 'It starts today', body: `Marking on "${card}" starts today.` }),
  },
  turn: {
    tr: ({ card }) => ({ title: 'Sıra sende', body: `"${card}" kartında sıra sende.` }),
    en: ({ card }) => ({ title: 'Your turn', body: `It's your turn on "${card}".` }),
  },
  opens: {
    tr: ({ card }) => ({ title: '7 gün kaldı', body: `"${card}" kartının ödülleri bir hafta sonra açılıyor.` }),
    en: ({ card }) => ({ title: '7 days to go', body: `The rewards on "${card}" open in a week.` }),
  },
};

export function text(kind: keyof typeof T | string, locale: string, v: { name?: string; card: string }) {
  const lang: Lang = locale === 'tr' ? 'tr' : 'en';
  const make = T[kind]?.[lang] ?? T.punched![lang];
  return make({ name: v.name?.trim() || (lang === 'tr' ? 'Biri' : 'Someone'), card: v.card });
}
