/**
 * İftar sayacı ayarları. Sayaç varsayılan olarak kapalıdır; kullanıcı açınca konum izni
 * (yalnızca uygulama açıkken, yaklaşık konum) istenir ya da yer listeden seçilir.
 * Kural: yanlış bir saat göstermektense hiç göstermemek. Güvenilir hesaplanamayan yerde sayaç
 * gizlenir ve nedeni burada yazar. Kaynak ve "Yerel takviminle doğrula" notu her zaman görünür.
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Field, Group, Label, Notice, Row, Toggle } from '@/components/common';
import { AppText, BigButton, Header, IconButton, Screen } from '@/components/ui';
import { ADJUST_RANGE, clampAdjust, clockIn, METHOD_IDS, remaining, type MethodId } from '@/core/iftar';
import { CITIES } from '@/data/cities';
import { useTranslation } from '@/i18n';
import { chooseCity, chooseDistrict, clearPlace, locate, PROVINCES, useIftar, type Province } from '@/services/iftar';
import { confirm } from '@/store/prompt';
import { useSettings } from '@/store/settings';
import { palettes, spacing } from '@/theme';

const fold = (text: string) => text.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');

export function IftarSettingsScreen() {
  const { t } = useTranslation();
  const palette = palettes.ramadan;
  const iftar = useSettings((x) => x.iftar);
  const place = useSettings((x) => x.place);
  const set = useSettings((x) => x.set);
  const { result, method, now } = useIftar();
  const [picking, setPicking] = useState(false);
  const [methods, setMethods] = useState(false);
  const [query, setQuery] = useState('');
  const [province, setProvince] = useState<Province | null>(null);
  const [busy, setBusy] = useState(false);

  const patch = (change: Partial<typeof iftar>) => set({ iftar: { ...iftar, ...change } });

  const askLocation = async () => {
    // Sistem penceresinden önce uygulamanın kendi açıklaması.
    if (!(await confirm({ icon: 'location', title: t('iftar.location.title'), body: t('iftar.location.body'), confirm: t('common.continue'), cancel: t('iftar.pick') }))) {
      setPicking(true);
      return;
    }
    setBusy(true);
    const found = await locate(true);
    setBusy(false);
    if (found === 'denied' || found === 'failed') {
      await confirm({ title: found === 'denied' ? t('iftar.location.denied') : t('iftar.location.failed'), body: t('iftar.location.pickInstead'), confirm: t('common.ok') });
      setPicking(true);
    }
  };

  const enable = (enabled: boolean) => {
    patch({ enabled });
    if (enabled && !place) void askLocation();
  };

  const pickDistrict = async (district: string) => {
    if (!province) return;
    setBusy(true);
    const found = await chooseDistrict(province, district);
    setBusy(false);
    if (!found) {
      await confirm({ title: t('iftar.district.failed'), body: t('iftar.district.failed.body'), confirm: t('common.ok') });
      return;
    }
    setPicking(false);
    setProvince(null);
    setQuery('');
  };

  const q = fold(query.trim());
  const provinces = useMemo(() => (q ? PROVINCES.filter((p) => fold(p.name).includes(q)) : PROVINCES), [q]);
  const cities = useMemo(() => (q ? CITIES.filter((c) => fold(c.name).includes(q)) : CITIES), [q]);
  const districts = useMemo(() => (province ? (q ? province.districts.filter((d) => fold(d).includes(q)) : province.districts) : []), [province, q]);

  if (picking) {
    return (
      <Screen scroll palette={palette}>
        <Header
          title={province ? province.name : t('iftar.pick')}
          onBack={() => {
            setQuery('');
            if (province) setProvince(null);
            else setPicking(false);
          }}
        />
        <View style={{ gap: spacing.md, opacity: busy ? 0.5 : 1 }} pointerEvents={busy ? 'none' : 'auto'}>
          <Field value={query} onChangeText={setQuery} placeholder={t('iftar.search')} accessibilityLabel={t('iftar.search')} autoCorrect={false} testID="iftar-search" />
          {province ? (
            <Group>
              <Row title={t('iftar.center', { name: province.name })} onPress={() => void pickDistrict(province.name)} />
              {districts
                .filter((d) => d !== province.name && d !== 'Merkez')
                .map((d) => (
                  <Row key={d} title={d} onPress={() => void pickDistrict(d)} />
                ))}
            </Group>
          ) : (
            <>
              <Group title={t('iftar.turkey')}>
                {provinces.slice(0, q ? 81 : 12).map((p) => (
                  <Row
                    key={p.id}
                    title={p.name}
                    onPress={() => {
                      setProvince(p);
                      setQuery('');
                    }}
                  />
                ))}
                {!q ? <AppText variant="caption" color={palette.muted}>{t('iftar.search.hint')}</AppText> : null}
              </Group>
              <Group title={t('iftar.world')}>
                {cities.map((c) => (
                  <Row
                    key={`${c.name}-${c.country}`}
                    title={c.name}
                    value={c.country}
                    onPress={() => {
                      chooseCity(c);
                      setPicking(false);
                      setQuery('');
                    }}
                  />
                ))}
              </Group>
            </>
          )}
        </View>
      </Screen>
    );
  }

  if (methods) {
    return (
      <Screen scroll palette={palette}>
        <Header title={t('iftar.method')} onBack={() => setMethods(false)} />
        <Group>
          <Row title={t('iftar.method.auto')} icon={iftar.method === null ? 'check' : undefined} onPress={() => (patch({ method: null }), setMethods(false))} />
          {METHOD_IDS.map((id: MethodId) => (
            <Row key={id} title={t(`iftar.method.${id}`)} icon={iftar.method === id ? 'check' : undefined} onPress={() => (patch({ method: id }), setMethods(false))} />
          ))}
        </Group>
      </Screen>
    );
  }

  const left = result.status === 'ok' ? remaining(result.at, now) : null;
  return (
    <Screen scroll palette={palette}>
      <Header title={t('settings.iftar')} />
      <View style={{ gap: spacing.lg, opacity: busy ? 0.5 : 1 }} pointerEvents={busy ? 'none' : 'auto'}>
        <Group>
          <Toggle label={t('iftar.enable')} value={iftar.enabled} onChange={enable} />
          <AppText variant="caption" color={palette.muted}>
            {t('iftar.about')}
          </AppText>
        </Group>

        {iftar.enabled ? (
          <>
            {result.status === 'ok' && left ? (
              <Group title={result.place.name}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
                  <AppText variant="display">{clockIn(result.place.timeZone, result.at)}</AppText>
                  <AppText variant="bodyBold" style={{ flex: 1, paddingBottom: spacing.xs }}>
                    {t('iftar.left', { h: left.hours, m: left.minutes })}
                  </AppText>
                </View>
                <Label>{result.source.kind === 'official' ? t('iftar.source.official') : `${t('iftar.source.calculated')} · ${t(`iftar.method.${result.source.method}`)}`}</Label>
                <Notice text={t('iftar.verify.long')} icon="info" />
              </Group>
            ) : (
              <Notice
                icon="info"
                text={result.status === 'hidden' && result.reason === 'highLatitude' ? t('iftar.hidden.highLatitude') : result.status === 'hidden' && result.reason === 'disabledInCountry' ? t('iftar.hidden.disabled') : t('iftar.hidden.noLocation')}
              />
            )}

            <Group title={t('iftar.place')}>
              <Row icon="location" title={place?.name ?? t('settings.iftar.noPlace')} detail={place ? (place.origin === 'device' ? t('iftar.place.device') : t('iftar.place.manual')) : undefined} />
              <BigButton label={t('iftar.useLocation')} icon="location" tone="secondary" compact onPress={() => void askLocation()} testID="iftar-locate" />
              <BigButton label={t('iftar.pick')} tone="ghost" compact onPress={() => setPicking(true)} testID="iftar-pick" />
              {place ? <BigButton label={t('iftar.clear')} tone="ghost" compact onPress={clearPlace} /> : null}
            </Group>

            <Group title={t('iftar.method')}>
              <Row title={iftar.method ? t(`iftar.method.${iftar.method}`) : t('iftar.method.auto')} detail={iftar.method === null && method ? t(`iftar.method.${method}`) : undefined} onPress={() => setMethods(true)} testID="iftar-method" />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Label>{t('iftar.adjust')}</Label>
                  <AppText variant="heading">{t('iftar.adjust.value', { n: `${iftar.adjustMinutes > 0 ? '+' : ''}${iftar.adjustMinutes}` })}</AppText>
                </View>
                <IconButton icon="minus" label={t('iftar.adjust.less')} disabled={iftar.adjustMinutes <= ADJUST_RANGE.min} onPress={() => patch({ adjustMinutes: clampAdjust(iftar.adjustMinutes - 1) })} />
                <IconButton icon="plus" label={t('iftar.adjust.more')} disabled={iftar.adjustMinutes >= ADJUST_RANGE.max} onPress={() => patch({ adjustMinutes: clampAdjust(iftar.adjustMinutes + 1) })} />
              </View>
              <AppText variant="caption" color={palette.muted}>
                {t('iftar.adjust.note')}
              </AppText>
            </Group>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
