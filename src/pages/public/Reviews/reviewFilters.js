import { COUNTRIES } from '../../../config/countries.js';
import { DESTINATION_SPECIALTIES, specialtiesFor } from '../../../config/specialties.js';

/**
 * Review filters (Figma 139:18259 · no results 139:18660): the treatment country
 * (Almaniya / Türkiyə / Azərbaycan) and the specialty ("İstiqamət").
 *
 * CustomerView gives both (doc Bölmə 5, task 11): `treatmentCountry` ('germany' |
 * 'turkey' | 'azerbaijan') and `specialty` (the specialty key). Its `country` is the
 * patient's own country. Older reviews have neither, so they show under "Bütün rəylər" only.
 */

const normalize = (value) => String(value ?? '').trim().toLowerCase();

/** The treatment country key of a review, or null. */
export function reviewCountry(review) {
    const value = normalize(review?.treatmentCountry);
    if (!value) return null;
    return COUNTRIES.find((c) => c.key === value || c.match.includes(value))?.key ?? null;
}

/** The specialty key of a review, or null. */
export function reviewSpecialty(review) {
    const value = String(review?.specialty ?? '').trim();
    return value || null;
}

const ALL_SPECIALTIES = [...new Set(Object.keys(DESTINATION_SPECIALTIES).flatMap(specialtiesFor))];

/** Options of the "İstiqamət" select: the chosen country's specialties, or all of them. */
export const specialtyOptions = (country) => (country ? specialtiesFor(country) : ALL_SPECIALTIES);

export const COUNTRY_KEYS = COUNTRIES.map((c) => c.key);
