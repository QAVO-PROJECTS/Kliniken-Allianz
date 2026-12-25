import {createBrowserRouter, redirect} from "react-router-dom";
import i18n, {SUPPORTED_LANGUAGES} from "../i18n/index.js";
// Localized Navigate: "/blog" inside /en/... goes to /en/blog (relative admin targets are left alone).
import {Navigate, detectedLanguage, i18nReady} from "../i18n/routing.jsx";
import RootLayout from "./RootLayout.jsx";
import RouteError from "./RouteError.jsx";
import RouteFallback from "./RouteFallback.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import ProtectedRoute from "../features/auth/ProtectedRoute.jsx";
import GuestRoute from "../features/auth/GuestRoute.jsx";

/**
 * Route-level code splitting: `lazy` loads the page chunk before the navigation commits,
 * so the current page stays on screen (with a top progress bar) instead of flashing a spinner.
 * Pass `props` for pages that are reused with different props (e.g. isGermany).
 */
const page = (load, props) => async () => {
    const {default: Component} = await load();
    return props ? {element: <Component {...props}/>} : {Component};
};

/** Like `page`, but wraps the loaded component (used for guarded routes). */
const guarded = (load, Guard) => async () => {
    const {default: Component} = await load();
    return {element: <Guard><Component/></Guard>};
};

/** Sends a URL without a supported language prefix to the same path under the visitor's language. */
const localeRedirect = ({request}) => {
    const url = new URL(request.url);
    const path = url.pathname === "/" ? "" : url.pathname;
    return redirect(`/${detectedLanguage()}${path}${url.search}`);
};

/**
 * Public pages live under /:lang. A valid prefix sets the UI language before the page renders;
 * a wrong-case one (/EN/blog) is normalised; anything else (/destinations/...) is a path that had no prefix.
 */
const langLoader = async (args) => {
    const {lang} = args.params;
    if (!SUPPORTED_LANGUAGES.includes(lang)) {
        const lower = lang.toLowerCase();
        if (SUPPORTED_LANGUAGES.includes(lower)) {
            const url = new URL(args.request.url);
            return redirect(`/${lower}${url.pathname.slice(lang.length + 1)}${url.search}`);
        }
        return localeRedirect(args);
    }
    await i18nReady();
    if (i18n.language !== lang) await i18n.changeLanguage(lang);
    return null;
};

/** The CMS UI is in Azerbaijani only, whatever language the public site was left in. */
const cmsLoader = async () => {
    await i18nReady();
    if (i18n.language !== "az") await i18n.changeLanguage("az");
    return null;
};

const publicRoutes = [
    {index: true, lazy: page(() => import("../pages/public/Home/index.jsx"))},
    {path: "reviews", lazy: page(() => import("../pages/public/Reviews/index.jsx"))},
    // V1 Contact is no longer routed (its CtaBand / EnquiryForm are still used by V1 pages).
    // {path: "contact", lazy: page(() => import("../pages/public/Contact/index.jsx"))},
    {path: "contact", lazy: page(() => import("../pages/public/ContactPage/index.jsx"))},
    {path: "destinations", lazy: page(() => import("../pages/public/Destinations/index.jsx"))},
    {path: "destinations/:country", lazy: page(() => import("../pages/public/Destination/index.jsx"))},
    {path: "partner-hospitals", lazy: page(() => import("../pages/public/PartnerHospitals/index.jsx"))},
    {path: "partner-hospitals/:country", lazy: page(() => import("../pages/public/PartnerHospitals/index.jsx"))},
    {path: "partner-hospitals/:country/:id", lazy: page(() => import("../pages/public/PartnerClinic/index.jsx"))},
    {path: "clinics", lazy: page(() => import("../pages/public/Clinics/index.jsx"), {isGermany: false})},
    {path: "germany-clinics", lazy: page(() => import("../pages/public/Clinics/index.jsx"), {isGermany: true})},
    // V1 Sanatoriums / SanatoriumDetail are no longer routed (V2: SanatoriumCatalog, SanatoriumPage).
    {path: "sanatoriums", lazy: page(() => import("../pages/public/SanatoriumCatalog/index.jsx"))},
    {path: "sanatoriums/:id", lazy: page(() => import("../pages/public/SanatoriumPage/index.jsx"))},
    // V1 Tours / TourDetail are no longer routed: tours live under /services/wellness.
    // {path: "tours", lazy: page(() => import("../pages/public/Tours/index.jsx"))},
    // {path: "tours/:id", lazy: page(() => import("../pages/public/TourDetail/index.jsx"))},
    {path: "tours", element: <Navigate to="/services/wellness#regional-tours" replace/>},
    {path: "tours/:id", lazy: page(() => import("../pages/public/TourPage/index.jsx"))},
    // V1 Services list is no longer routed (V2: ServicesOverview).
    {path: "services", lazy: page(() => import("../pages/public/ServicesOverview/index.jsx"))},
    // V2 treatment process template (one page, three slugs) — listed before services/:id.
    {path: "services/treatment-in-azerbaijan", lazy: page(() => import("../pages/public/ProcessPage/index.jsx"))},
    {path: "services/treatment-in-germany", lazy: page(() => import("../pages/public/ProcessPage/index.jsx"))},
    {path: "services/treatment-in-turkey", lazy: page(() => import("../pages/public/ProcessPage/index.jsx"))},
    {path: "services/wellness", lazy: page(() => import("../pages/public/Wellness/index.jsx"))},
    {path: "services/additional", lazy: page(() => import("../pages/public/AdditionalServices/index.jsx"))},
    {path: "services/wellness/:id", lazy: page(() => import("../pages/public/TourPage/index.jsx"))},
    // V1 ServiceDetail is no longer routed: old id links go to /services, unknown slugs are 404.
    // {path: "services/:id", lazy: page(() => import("../pages/public/ServiceDetail/index.jsx"))},
    {path: "services/:id", lazy: page(() => import("../pages/public/ServicesOverview/LegacyService.jsx"))},
    {path: "doctors", lazy: page(() => import("../pages/public/Doctors/index.jsx"))},
    {path: "doktor/:id", lazy: page(() => import("../pages/public/DoctorDetail/index.jsx"))},
    // V1 ClinicDetail is no longer routed: /clinics/:id renders the V2 page, which redirects to /partner-hospitals/{country}/{id}.
    // {path: "clinics/:id", lazy: page(() => import("../pages/public/ClinicDetail/index.jsx"))},
    {path: "clinics/:id", lazy: page(() => import("../pages/public/PartnerClinic/index.jsx"))},
    {path: "category/:id", lazy: page(() => import("../pages/public/CategoryDetail/index.jsx"))},
    // V1 About is no longer routed.
    // {path: "about", lazy: page(() => import("../pages/public/About/index.jsx"))},
    {path: "about", lazy: page(() => import("../pages/public/AboutPage/index.jsx"))},
    // V1 blog pages are no longer routed: /blogs moves to /blog, /blogs/:id renders the V2 article, which redirects to /blog/{category}/{id}.
    // {path: "blogs", lazy: page(() => import("../pages/public/Blogs/index.jsx"))},
    // {path: "blogs/:id", lazy: page(() => import("../pages/public/BlogDetail/index.jsx"))},
    {path: "blogs", element: <Navigate to="/blog" replace/>},
    {path: "blogs/:id", lazy: page(() => import("../pages/public/BlogArticle/index.jsx"))},
    {path: "blog", lazy: page(() => import("../pages/public/BlogList/index.jsx"))},
    {path: "blog/news", lazy: page(() => import("../pages/public/BlogList/index.jsx"), {category: "news"})},
    {path: "blog/patient-guide", lazy: page(() => import("../pages/public/BlogList/index.jsx"), {category: "patient-guide"})},
    {path: "blog/:category/:id", lazy: page(() => import("../pages/public/BlogArticle/index.jsx"))},
    {path: "cars/:id", lazy: page(() => import("../pages/public/CarDetail/index.jsx"))},
    {path: "privacy-policy", lazy: page(() => import("../pages/public/PrivacyPolicy/index.jsx"))},
    {path: "*", lazy: page(() => import("../pages/public/NotFound/index.jsx"))},
];

const adminRoutes = [
    {index: true, loader: () => redirect("/admin/inquiries")},

    {path: "category", lazy: page(() => import("../pages/admin/category/CategoryList/index.jsx"))},
    {path: "category/add", lazy: page(() => import("../pages/admin/category/CategoryCreate/index.jsx"))},
    {path: "category/edit/:id", lazy: page(() => import("../pages/admin/category/CategoryEdit/index.jsx"))},
    {path: "category/servis/:id", lazy: page(() => import("../pages/admin/service/ServiceList/index.jsx"))},
    {path: "category/servis/add/:id", lazy: page(() => import("../pages/admin/service/ServiceCreate/index.jsx"))},
    {path: "category/servis/edit/:id", lazy: page(() => import("../pages/admin/service/ServiceEdit/index.jsx"))},

    // V2 paths. Sections without a page yet share the placeholder.
    {path: "inquiries", lazy: page(() => import("../pages/admin/inquiries/InquiryList.jsx"))},
    {path: "inquiries/:id", lazy: page(() => import("../pages/admin/inquiries/InquiryDetail.jsx"))},
    {path: "contact", loader: () => redirect("/admin/inquiries")},
    {path: "countries", lazy: page(() => import("../pages/admin/countries/CountryList.jsx"))},
    {path: "countries/:key", lazy: page(() => import("../pages/admin/countries/CountryEditor.jsx"))},
    {path: "processes", lazy: page(() => import("../pages/admin/processes/ProcessList.jsx"))},
    {path: "processes/:key", lazy: page(() => import("../pages/admin/processes/ProcessEditor.jsx"))},
    {path: "pages", lazy: page(() => import("../pages/admin/pages-v2/PagesList.jsx"))},
    {path: "pages/:key", lazy: page(() => import("../pages/admin/pages-v2/PageEditor.jsx"))},
    {path: "settings", loader: () => redirect("/admin/settings/metrics")},
    {path: "settings/:tab", lazy: page(() => import("../pages/admin/settings/SettingsPage.jsx"))},

    // V2 reviews. The V1 pages in pages/admin/review stay in the repo, unrouted.
    {path: "reviews", lazy: page(() => import("../pages/admin/reviews-v2/ReviewList.jsx"))},
    {path: "reviews/new", lazy: page(() => import("../pages/admin/reviews-v2/ReviewForm.jsx"))},
    {path: "reviews/:id", lazy: page(() => import("../pages/admin/reviews-v2/ReviewForm.jsx"))},
    {path: "serh", loader: () => redirect("/admin/reviews")},
    {path: "serh/add", loader: () => redirect("/admin/reviews/new")},
    {path: "serh/edit/:id", loader: ({params}) => redirect(`/admin/reviews/${params.id}`)},

    // Team members ("Komandamız", About page). No Figma frame; /TeamMember/* API.
    {path: "team", lazy: page(() => import("../pages/admin/team/TeamList.jsx"))},
    {path: "team/new", lazy: page(() => import("../pages/admin/team/TeamForm.jsx"))},
    {path: "team/:id", lazy: page(() => import("../pages/admin/team/TeamForm.jsx"))},

    // V2 additional services + hotels. The V1 hotel pages in pages/admin/hotel stay in the repo, unrouted.
    {path: "additional-services", lazy: page(() => import("../pages/admin/extras/ServiceGroups.jsx"))},
    {path: "additional-services/:id", lazy: page(() => import("../pages/admin/extras/ServiceForm.jsx"))},
    {path: "hotels", lazy: page(() => import("../pages/admin/extras/HotelList.jsx"))},
    {path: "hotels/new", lazy: page(() => import("../pages/admin/extras/HotelForm.jsx"))},
    {path: "hotels/:id", lazy: page(() => import("../pages/admin/extras/HotelForm.jsx"))},
    {path: "otel", loader: () => redirect("/admin/hotels")},
    {path: "otel/add", loader: () => redirect("/admin/hotels/new")},
    {path: "otel/edit/:id", loader: ({params}) => redirect(`/admin/hotels/${params.id}`)},

    // V2 wellness tours. The V1 pages in pages/admin/tour stay in the repo, unrouted.
    {path: "wellness", lazy: page(() => import("../pages/admin/tours/TourList.jsx"))},
    {path: "wellness/new", lazy: page(() => import("../pages/admin/tours/TourForm.jsx"))},
    {path: "wellness/:id", lazy: page(() => import("../pages/admin/tours/TourForm.jsx"))},
    {path: "tours", loader: () => redirect("/admin/wellness")},
    {path: "tours/add", loader: () => redirect("/admin/wellness/new")},
    {path: "tours/edit/:id", loader: ({params}) => redirect(`/admin/wellness/${params.id}`)},

    // V2 clinics (one list for every country). The V1 pages in pages/admin/clinic stay in the repo, unrouted.
    {path: "clinics", lazy: page(() => import("../pages/admin/clinics/ClinicList.jsx"))},
    {path: "clinics/new", lazy: page(() => import("../pages/admin/clinics/ClinicForm.jsx"))},
    {path: "clinics/:id", lazy: page(() => import("../pages/admin/clinics/ClinicForm.jsx"))},
    {path: "clinic", loader: () => redirect("/admin/clinics")},
    {path: "clinic/add", loader: () => redirect("/admin/clinics/new")},
    {path: "clinic/edit/:id", loader: ({params}) => redirect(`/admin/clinics/${params.id}`)},
    {path: "germany-clinic", loader: () => redirect("/admin/clinics?country=germany")},
    {path: "germany-clinic/add", loader: () => redirect("/admin/clinics/new")},
    {path: "germany-clinic/edit/:id", loader: ({params}) => redirect(`/admin/clinics/${params.id}`)},

    {path: "doctors", lazy: page(() => import("../pages/admin/doctor/DoctorList/index.jsx"))},
    {path: "doctors/add", lazy: page(() => import("../pages/admin/doctor/DoctorCreate/index.jsx"))},
    {path: "doctors/edit/:id", lazy: page(() => import("../pages/admin/doctor/DoctorEdit/index.jsx"))},

    // V2 sanatoriums. The V1 pages in pages/admin/sanatorium stay in the repo, unrouted.
    {path: "sanatoriums", lazy: page(() => import("../pages/admin/sanatoriums/SanatoriumList.jsx"))},
    {path: "sanatoriums/new", lazy: page(() => import("../pages/admin/sanatoriums/SanatoriumForm.jsx"))},
    {path: "sanatoriums/:id", lazy: page(() => import("../pages/admin/sanatoriums/SanatoriumForm.jsx"))},
    {path: "sanatorium", loader: () => redirect("/admin/sanatoriums")},
    {path: "sanatorium/add", loader: () => redirect("/admin/sanatoriums/new")},
    {path: "sanatorium/edit/:id", loader: ({params}) => redirect(`/admin/sanatoriums/${params.id}`)},

    {path: "car", lazy: page(() => import("../pages/admin/car/CarList/index.jsx"))},
    {path: "car/add", lazy: page(() => import("../pages/admin/car/CarCreate/index.jsx"))},
    {path: "car/edit/:id", lazy: page(() => import("../pages/admin/car/CarEdit/index.jsx"))},

    // V2 blog. The V1 pages in pages/admin/blog stay in the repo, unrouted.
    {path: "blog", lazy: page(() => import("../pages/admin/blog-v2/BlogList.jsx"))},
    {path: "blog/categories", lazy: page(() => import("../pages/admin/blog-v2/BlogCategories.jsx"))},
    {path: "blog/new", lazy: page(() => import("../pages/admin/blog-v2/BlogForm.jsx"))},
    {path: "blog/:id", lazy: page(() => import("../pages/admin/blog-v2/BlogForm.jsx"))},
    {path: "newspaper", loader: () => redirect("/admin/blog")},
    {path: "newspaper/add", loader: () => redirect("/admin/blog/new")},
    {path: "newspaper/edit/:id", loader: ({params}) => redirect(`/admin/blog/${params.id}`)},
    // Unknown CMS address: CMS 404 inside the shell (not the localized public 404).
    {path: "*", lazy: page(() => import("../pages/admin/not-found/AdminNotFound.jsx"))},
];

export const routes = [
    {
        element: <RootLayout/>,
        errorElement: <RouteError fullscreen/>,
        hydrateFallbackElement: <RouteFallback fullscreen/>,
        children: [
            // "/" and any path without a language prefix move to the visitor's language:
            // /destinations/germany → /az/destinations/germany, so old links and bookmarks keep working.
            {path: "/", loader: localeRedirect},
            {
                path: "/:lang",
                loader: langLoader,
                element: <PublicLayout/>,
                children: [
                    // Pathless wrapper so page errors render inside the public layout (navbar/footer stay).
                    {errorElement: <RouteError/>, children: publicRoutes},
                ],
            },
            {
                path: "/admin",
                loader: cmsLoader,
                // Guard runs before the admin layout chunk is rendered.
                lazy: guarded(() => import("../layouts/AdminLayout/index.jsx"), ProtectedRoute),
                children: [
                    {errorElement: <RouteError/>, children: adminRoutes},
                ],
            },
            {
                path: "/admin/login",
                loader: cmsLoader,
                lazy: guarded(() => import("../features/auth/LoginPage/index.jsx"), GuestRoute),
            },
            // V1 login URL.
            {path: "/login", loader: () => redirect("/admin/login")},
        ],
    },
];

// Created once at module scope (never inside a component), so navigation state survives re-renders.
export const router = createBrowserRouter(routes);

export default router;
