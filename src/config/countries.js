// The three V2 destinations. Clinic records carry their country in `countryKey`
// ("germany"); older records only in `location*` (locationEng: "Germany" / "Turkey" / "Azerbaijan").
import germanyImg from '../assets/v2/home/dest-germany.jpg';
import turkeyImg from '../assets/v2/home/dest-turkey.jpg';
import azerbaijanImg from '../assets/v2/home/dest-azerbaijan.jpg';
import germanyWide from '../assets/v2/destinations/germany-wide.jpg';
import azerbaijanWide from '../assets/v2/destinations/azerbaijan-wide.jpg';
import { findNavItem } from './navigation.js';
import { recordSlug } from './recordSlug.js';

const destinationLink = (key) => findNavItem('destinations')?.children?.find((c) => c.key === key)?.to || '/';

export const COUNTRIES = [
    { key: 'germany', match: ['germany', 'almaniya', 'германия', 'ألمانيا'], image: germanyImg, wide: germanyWide },
    { key: 'turkey', match: ['turkey', 'türkiye', 'türkiyə', 'турция', 'تركيا'], image: turkeyImg, wide: turkeyImg },
    { key: 'azerbaijan', match: ['azerbaijan', 'azərbaycan', 'азербайджан', 'أذربيجان'], image: azerbaijanImg, wide: azerbaijanWide },
].map((c) => ({ ...c, to: destinationLink(c.key) }));

export const findCountry = (key) => COUNTRIES.find((c) => c.key === key) ?? null;

/** Country key of a clinic record, or null when it is not one of the three. */
export function clinicCountry(clinic) {
    const byKey = findCountry(clinic?.countryKey)?.key;
    if (byKey) return byKey;
    // Fallback for records without countryId: the location text in any language.
    const values = [clinic?.locationEng, clinic?.location, clinic?.locationRu, clinic?.locationArab]
        .filter(Boolean)
        .map((v) => String(v).trim().toLowerCase());
    return COUNTRIES.find((c) => values.some((v) => c.match.includes(v)))?.key ?? null;
}

/**
 * V2 clinic detail URL: /partner-hospitals/{country}/{slug} (English slug, see recordSlug).
 * Clinics outside the three countries keep the legacy /clinics/{slug}, which renders the same page.
 */
export function clinicPath(clinic) {
    const country = clinicCountry(clinic);
    const slug = recordSlug(clinic);
    return country ? `/partner-hospitals/${country}/${slug}` : `/clinics/${slug}`;
}
