import {
    BagIcon, BedIcon, CareIcon, ClinicIcon, DocumentIcon, GlobeIcon, InboxIcon,
    PagesIcon, ReviewIcon, RouteIcon, SettingsIcon, TeamIcon,
} from "../CmsIcons.jsx";

/** The CMS opens on the inquiries list (there is no dashboard). */
export const ADMIN_HOME = "/admin/inquiries";
export const ADMIN_LOGIN = "/admin/login";

/**
 * CMS menu (Figma "CMS Sidebar", 206:26654). `path` is the section's landing page.
 * `match` lists further paths that belong to the section. Sections without a
 * backend API (countries, processes, pages, settings, additional service groups)
 * open in preview mode; see each section's model file.
 *
 * Not in the V2 menu (absent from Figma), routes still work by URL:
 * /admin/category, /admin/doctors, /admin/car.
 */
export const ADMIN_NAV = [
    {
        key: "inquiries",
        items: [{ path: ADMIN_HOME, icon: InboxIcon, label: "Müraciətlər" }],
    },
    {
        key: "content",
        label: "Məzmun",
        items: [
            { path: "/admin/countries", icon: GlobeIcon, label: "Ölkələr və ixtisaslar" },
            { path: "/admin/clinics", icon: ClinicIcon, label: "Klinikalar" },
            { path: "/admin/sanatoriums", icon: BedIcon, label: "Sanatoriyalar" },
            { path: "/admin/wellness", icon: BagIcon, label: "Sağlamlıq turizmi" },
            { path: "/admin/processes", icon: RouteIcon, label: "Proseslər" },
            { path: "/admin/additional-services", match: ["/admin/hotels"], icon: CareIcon, label: "Əlavə xidmətlər" },
            { path: "/admin/blog", icon: DocumentIcon, label: "Bloq" },
            { path: "/admin/reviews", icon: ReviewIcon, label: "Rəylər" },
            // No Figma frame (the designer left it out): the About page's team block. See pages/admin/team.
            { path: "/admin/team", icon: TeamIcon, label: "Komandamız" },
        ],
    },
    {
        key: "site",
        label: "Sayt",
        items: [
            { path: "/admin/pages", icon: PagesIcon, label: "Səhifələr" },
            { path: "/admin/settings", icon: SettingsIcon, label: "Ayarlar" },
        ],
    },
];

const ALL_ITEMS = ADMIN_NAV.flatMap((g) => g.items);
const within = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

/** Nav item whose section contains `pathname` (e.g. /admin/clinic/edit/3 → Klinikalar). */
export const findNavItem = (pathname) =>
    ALL_ITEMS.find((item) => [item.path, ...(item.match ?? [])].some((base) => within(pathname, base)));
