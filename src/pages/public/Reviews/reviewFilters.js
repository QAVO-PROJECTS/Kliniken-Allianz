import { COUNTRIES } from '../../../config/countries.js';
import { DESTINATION_SPECIALTIES, specialtiesFor } from '../../../config/specialties.js';

/**
 * Review filters (Figma 139:18259 · no results 139:18660): the treatment country
 * (Almaniya / Türkiyə / Azərbaycan) and the specialty ("İstiqamət").
 *
 * The CustomerView API has no such fields yet: its `country` is the patient's own
 * country (USA, Russia…). The backend is to add `treatmentCountry`
 * ('germany' | 'turkey' | 'azerbaijan', or a localized name) and `specialty`
 * (a key from config/specialties.js). Until then only "Bütün rəylər" lists reviews.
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
