import { useMemo } from 'react';
import { useGetAllCountriesQuery } from '../../api/userApi.js';
import { COUNTRIES } from '../../config/countries.js';

const COUNTRY_KEYS = new Set(COUNTRIES.map((c) => c.key));

/**
 * Country keys in the CMS order (Kliniken-API.md, GET /Country/get-all-countries: visitors get
 * the active countries, by sortOrder), or null until it answers and when it fails, so the
 * built-in order of COUNTRIES stays. One cached request serves every page.
 */
export function useCountryOrder() {
    const { data } = useGetAllCountriesQuery();
    return useMemo(() => {
        const list = Array.isArray(data?.data) ? data.data : [];
        const keys = list
            .filter((c) => c?.key && c.isActive !== false)
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((c) => c.key);
        return keys.some((key) => COUNTRY_KEYS.has(key)) ? keys : null;
    }, [data]);
}

/**
 * `items` with their countries in the CMS order. Items that are not a country (e.g. "All
 * destinations" in the menu) keep their place. A country the CMS switched off is left out,
 * unless `hideMissing` is false (then it goes last). Without an order the items come back as they are.
 */
export function orderCountries(items, order, { keyOf = (item) => item.key, hideMissing = true } = {}) {
    if (!order) return items;
    const rank = new Map(order.map((key, i) => [key, i]));
    const isCountry = (item) => COUNTRY_KEYS.has(keyOf(item));
    const sorted = items
        .filter((item) => isCountry(item) && (!hideMissing || rank.has(keyOf(item))))
        .sort((a, b) => (rank.get(keyOf(a)) ?? Infinity) - (rank.get(keyOf(b)) ?? Infinity));
    let next = 0;
    return items.reduce((out, item) => {
        if (!isCountry(item)) out.push(item);
        else if (next < sorted.length) out.push(sorted[next++]);
        return out;
    }, []);
}

/** The V2 countries (config/countries.js) in the CMS order, without the switched-off ones. */
export function useCountries() {
    const order = useCountryOrder();
    return useMemo(() => orderCountries(COUNTRIES, order), [order]);
}
