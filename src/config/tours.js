// V2 wellness routes (Figma 132:15207 wellness, 133:14810 tour detail).
// Tours come from the API (/Tours/get-all-tours); each opens the shared tour
// template. The id is the URL key, as for clinics and sanatoriums, until the
// API has slugs.

export const WELLNESS_PATH = '/services/wellness';

/** Anchors of the three wellness sections. */
export const WELLNESS_SECTIONS = {
    sanatoriums: 'sanatoriums',
    naftalanTour: 'naftalan-tour',
    tours: 'regional-tours',
};

/** Tour detail URL. */
export const tourPath = (tour) => `${WELLNESS_PATH}/${tour.id}`;

/** All tours are in Azerbaijan (inquiry destination). */
export const TOUR_DESTINATION = 'azerbaijan';
