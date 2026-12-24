import { recordSlug } from './recordSlug.js';

// V2 wellness routes (Figma 132:15207 wellness, 133:14810 tour detail).
// Tours come from the API (/Tours/get-all-tours); each opens the shared tour
// template under its English slug (recordSlug), as clinics and sanatoriums do.

export const WELLNESS_PATH = '/services/wellness';

/** Anchors of the three wellness sections. */
export const WELLNESS_SECTIONS = {
    sanatoriums: 'sanatoriums',
    naftalanTour: 'naftalan-tour',
    tours: 'regional-tours',
};

/** Tour detail URL: /services/wellness/{slug} (the API also finds a tour by id or by any slug). */
export const tourPath = (tour) => `${WELLNESS_PATH}/${recordSlug(tour)}`;

/** A tour's `type` (one per tour); older tours have none (null). */
export const TOUR_TYPE = {
    sanatoriumTrip: 'SanatoriumTrip',
    naftalanTour: 'NaftalanTour',
    cityTour: 'CityTour',
    regionTour: 'RegionTour',
};
const KNOWN_TYPES = Object.values(TOUR_TYPE);

/** i18n key of the type's label (tourDetailV2.types.*), or '' for none or an unknown value. */
export const tourTypeKey = (type) => (KNOWN_TYPES.includes(type) ? `tourDetailV2.types.${type}` : '');

/** All tours are in Azerbaijan (inquiry destination). */
export const TOUR_DESTINATION = 'azerbaijan';
