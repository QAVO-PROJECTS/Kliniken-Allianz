// "Yaşadığı ölkə" options: ISO 3166-1 alpha-2 codes, named in the UI language
// by Intl.DisplayNames (no translation files needed). Azerbaijan comes first.
const CODES = (
    'AZ AF AL DZ AD AO AG AR AM AU AT BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD ' +
    'CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ ' +
    'IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR ' +
    'NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA ' +
    'KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'
).split(' ');

const cache = new Map();

/** [{ code, name }] for a language, Azerbaijan first, the rest sorted by name. */
export function regionOptions(lang) {
    const key = lang || 'az';
    if (cache.has(key)) return cache.get(key);

    let names;
    try {
        names = new Intl.DisplayNames([key, 'en'], { type: 'region' });
    } catch {
        names = { of: (code) => code };
    }
    const [first, ...rest] = CODES.map((code) => ({ code, name: names.of(code) || code }));
    const collator = new Intl.Collator(key);
    const list = [first, ...rest.sort((a, b) => collator.compare(a.name, b.name))];
    cache.set(key, list);
    return list;
}
