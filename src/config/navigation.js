// V2 site navigation: one source for the header, the mobile / tablet menu and
// the footer. Labels are i18n keys under "nav.*".
//
// `to` points at the routes that exist today. The V2 slug each item moves to
// once the /:lang routing lands is noted in `v2`, so that switch is one edit here.

export const NAV_ITEMS = [
    {
        key: 'destinations',
        to: '/destinations',
        v2: '/destinations',
        match: ['/destinations'],
        children: [
            { key: 'allDestinations', to: '/destinations', v2: '/destinations' },
            { key: 'germany', to: '/destinations/germany', v2: '/destinations/germany' },
            { key: 'turkey', to: '/destinations/turkey', v2: '/destinations/turkey' },
            { key: 'azerbaijan', to: '/destinations/azerbaijan', v2: '/destinations/azerbaijan' },
        ],
    },
    { key: 'partnerHospitals', to: '/partner-hospitals', v2: '/partner-hospitals', match: ['/partner-hospitals', '/clinics', '/germany-clinics', '/sanatoriums'] },
    {
        key: 'services',
        to: '/services',
        v2: '/services',
        // /sanatoriums belongs to Partner hospitals in V2 (Figma highlights that item there).
        match: ['/services'],
        children: [
            { key: 'allServices', to: '/services', v2: '/services' },
            { key: 'treatmentAzerbaijan', to: '/services/treatment-in-azerbaijan', v2: '/services/treatment-in-azerbaijan' },
            { key: 'treatmentGermany', to: '/services/treatment-in-germany', v2: '/services/treatment-in-germany' },
            { key: 'treatmentTurkey', to: '/services/treatment-in-turkey', v2: '/services/treatment-in-turkey' },
            { key: 'wellness', to: '/services/wellness', v2: '/services/wellness' },
            { key: 'additionalServices', to: '/services/additional', v2: '/services/additional' },
        ],
    },
    { key: 'reviews', to: '/reviews', v2: '/reviews', match: ['/reviews'] },
    { key: 'blog', to: '/blog', v2: '/blog', match: ['/blog', '/blogs'] },
    { key: 'about', to: '/about', v2: '/about', match: ['/about'] },
    { key: 'contact', to: '/contact', v2: '/contact', match: ['/contact'] },
];

// Inquiry CTAs open the shared modal (features/inquiry: useInquiry); a plain link
// opens it with ?inquiry=1&destination=…&specialty=…

export const FOOTER_COLUMNS = [
    { key: 'menu', items: ['destinations', 'partnerHospitals', 'services', 'reviews'] },
    { key: 'company', items: ['blog', 'about', 'contact'] },
];

export const LEGAL_LINKS = [
    { key: 'privacy', to: '/privacy-policy' },
    // "İstifadə şərtləri" is in the footer design but has no page in Figma yet.
    // { key: 'terms', to: '/terms' },
];

export const findNavItem = (key) => NAV_ITEMS.find((item) => item.key === key);

/**
 * Active when the current path sits under one of the item's `match` prefixes.
 * (Explicit, because several items point at the same temporary route.)
 */
export const isNavItemActive = (item, pathname) =>
    (item.match || []).some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * aria-current for a nav link: "page" only on the item's own page, "true" while
 * inside its section (e.g. Blog on an article), otherwise undefined.
 */
export const navCurrent = (item, pathname) => {
    if (pathname === item.to) return 'page';
    return isNavItemActive(item, pathname) ? 'true' : undefined;
};
