import {createApi, fetchBaseQuery, defaultSerializeQueryArgs} from '@reduxjs/toolkit/query/react'
import {getToken, getValidToken, clearToken} from "../features/auth/authStorage.js";
import {TEAM_API_READY, TEAM_URL, teamPreview} from "../features/team/teamApi.js";

export const API_URL = (import.meta.env.VITE_API_URL || 'https://api.kliniken-allianz.com/api').replace(/\/+$/, '');

const TAG_TYPES = [
    'Category', 'Clinic', 'Doctor', 'Service', 'Otel', 'Tour', 'Sanatorium', 'Car', 'Newspaper', 'CustomerView', 'Contact', 'Form',
    'Country', 'City', 'Process', 'AdditionalService', 'NewspaperCategory',
    'Page', 'ContactInfo', 'Language', 'Metric', 'SourceDocument', 'Seo', 'WhatsAppTemplate',
    'TeamMember',
];
const LIST = 'LIST';

// --- cache tag helpers -------------------------------------------------------
// Every response has the shape { statusCode, data } where data is a list or an object.

const provideList = (type) => (result) => {
    const items = Array.isArray(result?.data) ? result.data : [];
    return [
        ...items.filter((item) => item?.id != null).map(({id}) => ({type, id})),
        {type, id: LIST},
    ];
};

const provideOne = (type) => (result, error, id) => [{type, id: result?.data?.id ?? id}];

/** Reads the entity id from a JSON body or a FormData body (admin edit forms send FormData). */
const idOf = (body) => {
    if (typeof FormData !== 'undefined' && body instanceof FormData) return body.get('id');
    return body?.id;
};

const invalidateList = (type, ...related) => () => [{type, id: LIST}, ...related];
const invalidateUpdated = (type, ...related) => (result, error, body) => {
    const id = idOf(body);
    return [{type, id: LIST}, ...(id != null ? [{type, id}] : []), ...related];
};
const invalidateDeleted = (type, ...related) => (result, error, id) => [{type, id: LIST}, {type, id}, ...related];

/**
 * List endpoints take optional query params (filters, search, page, pageSize; Kliniken-API.md §3 "Siyahılar").
 * Called without arguments they request the same URL as before.
 */
const listQuery = (url) => (params) => ({url, params: params ?? undefined});

// --- base query --------------------------------------------------------------

/**
 * The API shows drafts to a signed-in admin, so the token is sent only from the CMS (/admin...).
 * Public pages always see what a visitor sees, even when the admin is signed in in the same browser.
 */
export const isAdminPage = () => typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

const rawBaseQuery = fetchBaseQuery({
    baseUrl: API_URL,
    prepareHeaders: (headers) => {
        const token = isAdminPage() ? getValidToken() : null;
        if (token) {
            headers.set('Authorization', `Bearer ${token}`);
        }
        return headers;
    },
});

/** On 401 for a request made with a (possibly expired) admin token: log out and go to /admin/login. */
const baseQueryWithAuth = async (args, api, extraOptions) => {
    const hadToken = isAdminPage() && Boolean(getToken());
    const result = await rawBaseQuery(args, api, extraOptions);
    if (result.error?.status === 401 && hadToken) {
        clearToken();
        api.dispatch(userApi.util.resetApiState());
        if (!window.location.pathname.startsWith('/admin/login')) {
            window.location.assign('/admin/login');
        }
    }
    return result;
};

export const userApi = createApi({
    reducerPath: 'userApi',
    baseQuery: baseQueryWithAuth,
    // CMS and public pages keep separate cache entries, so drafts loaded in the CMS
    // (with the token) never show up on a public page that reads the same endpoint.
    serializeQueryArgs: (params) => `${isAdminPage() ? 'admin' : 'public'}|${defaultSerializeQueryArgs(params)}`,
    tagTypes: TAG_TYPES,
    endpoints: (builder) => ({
        postAdminLogin: builder.mutation({
            query: (admin) => ({
                url: `/Admin/login`,
                method: 'POST',
                body: admin,
                headers: {'Content-Type': 'application/json'}
            }),
        }),
        getAllCategory: builder.query({
            query: () => ({
                url: `/Category/get-all-categories`,
            }),
            providesTags: provideList('Category'),
        }),
        getCategoryById: builder.query({
            query: (id) => ({
                url: `/Category/get-category-by-id/${id}`,
            }),
            providesTags: provideOne('Category'),
        }),
        putCategory: builder.mutation({
            query: (category) => ({
                url: `/Category/update-category`,
                method: 'PUT',
                body: category,
            }),
            invalidatesTags: invalidateUpdated('Category', 'Service'),
        }),
        postCategory: builder.mutation({
            query: (data) => ({
                url: `/Category/create-category`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Category', 'Service'),
        }),
        deleteCategory: builder.mutation({
            query: (id) => ({
                url: `/Category/delete-category/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: invalidateDeleted('Category', 'Service'),
        }),
        getAllClinic: builder.query({
            // params: countryId, city, status (admin), search, page, pageSize
            query: listQuery(`/Clinic/get-all-clinics`),
            providesTags: provideList('Clinic'),
        }),
        getClinicByCategory: builder.query({
            query: (categoryId) => ({
                url: `/Clinic/get-clinics-by-category/${categoryId}`,
            }),
            providesTags: provideList('Clinic'),
        }),

        getClinicById: builder.query({
            query: (id) => ({
                url: `/Clinic/get-clinic-by-id/${id}`,
            }),
            providesTags: provideOne('Clinic'),
        }),
        putClinic: builder.mutation({
            query: (clinic) => ({
                url: `/Clinic/update-clinic`,
                method: 'PUT',
                body: clinic,
            }),
            invalidatesTags: invalidateUpdated('Clinic', 'Service', 'Category'),
        }),
        postClinic: builder.mutation({
            query: (data) => ({
                url: `/Clinic/create-clinic`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Clinic', 'Service', 'Category'),
        }),
        deleteClinic: builder.mutation({
            query: (id) => ({
                url: `/Clinic/delete-clinic/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: invalidateDeleted('Clinic', 'Service', 'Category'),
        }),
        getAllDoctors: builder.query({
            query: () => ({
                url: `/Doctors/get-all-doctors`,
            }),
            providesTags: provideList('Doctor'),
        }),
        getDoctorsById: builder.query({
            query: (id) => ({
                url: `/Doctors/get-doctor-by-id/${id}`,
            }),
            providesTags: provideOne('Doctor'),
        }),
        putDoctors: builder.mutation({
            query: (doctor) => ({
                url: `/Doctors/update-doctor`,
                method: 'PUT',
                body: doctor,
            }),
            invalidatesTags: invalidateUpdated('Doctor', 'Clinic'),
        }),
        postDoctors: builder.mutation({
            query: (data) => ({
                url: `/Doctors/create-doctor`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Doctor', 'Clinic'),
        }),
        deleteDoctors: builder.mutation({
            query: (id) => ({
                url: `/Doctors/delete-doctor/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: invalidateDeleted('Doctor', 'Clinic'),
        }),
        getAllService: builder.query({
            query: () => ({
                url: `/Service/get-all-services`,
            }),
            providesTags: provideList('Service'),
        }),
        getServiceById: builder.query({
            query: (id) => ({
                url: `/Service/get-service/${id}`,
            }),
            providesTags: provideOne('Service'),
        }),
        putService: builder.mutation({
            query: (service) => ({
                url: `/Service/update-service`,
                method: 'PUT',
                body: service,
            }),
            invalidatesTags: invalidateUpdated('Service', 'Category', 'Clinic', 'Sanatorium'),
        }),
        postService: builder.mutation({
            query: (data) => ({
                url: `/Service/create-service`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Service', 'Category', 'Clinic', 'Sanatorium'),
        }),
        deleteService: builder.mutation({
            query: (id) => ({
                url: `/Service/delete-service/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: invalidateDeleted('Service', 'Category', 'Clinic', 'Sanatorium'),
        }),
        postContact: builder.mutation({
            query: (contact) => ({
                url: `/Contact/create-contact`,
                method: 'POST',
                body: contact,
                headers: {'Content-Type': 'application/json'}
            }),
            invalidatesTags: invalidateList('Contact'),
        }),
        postContactTour: builder.mutation({
            query: (contact) => ({
                url: `/Contact/create-tour-contact`,
                method: 'POST',
                body: contact,
                headers: {'Content-Type': 'application/json'}
            }),
            invalidatesTags: invalidateList('Contact'),
        }),
        postContactService: builder.mutation({
            query: (contact) => ({
                url: `/Contact/create-service-contact`,
                method: 'POST',
                body: contact,
                headers: {'Content-Type': 'application/json'}
            }),
            invalidatesTags: invalidateList('Contact'),
        }),
        postContactClinic: builder.mutation({
            query: (contact) => ({
                url: `/Contact/create-clinic-contact`,
                method: 'POST',
                body: contact,
                headers: {'Content-Type': 'application/json'}
            }),
            invalidatesTags: invalidateList('Contact'),
        }),
        postContactSanatorium: builder.mutation({
            query: (contact) => ({
                url: `/Contact/create-sanatorium-contact`,
                method: 'POST',
                body: contact,
                headers: {'Content-Type': 'application/json'}
            }),
            invalidatesTags: invalidateList('Contact'),
        }),
        getAllContact: builder.query({
            // params: status[], dateFrom, dateTo, countryId[], specialtyId[], sourcePage[], language[], search, sort, page, pageSize
            query: listQuery(`/Contact/get-all-contacts`),
            providesTags: provideList('Contact'),
        }),
        /** One inquiry with its documents, status history and notifications. id: GUID, "MR-1003" or "1003". */
        getContactById: builder.query({
            query: (id) => ({url: `/Contact/get-contact-by-id/${encodeURIComponent(id)}`}),
            providesTags: provideOne('Contact'),
        }),
        // Used only when STATUS_API_READY in pages/admin/inquiries/inquiryModel.js is true.
        updateContactStatus: builder.mutation({
            query: ({ id, status, note }) => ({
                url: `/Contact/update-contact-status`,
                method: "PUT",
                body: { id, status, note },
            }),
            invalidatesTags: invalidateUpdated("Contact"),
        }),
        /** Removes a document uploaded for an inquiry that has not been sent yet. */
        deleteContactDocument: builder.mutation({
            query: ({ id, uploadToken }) => ({
                url: `/Contact/delete-contact-document/${id}`,
                method: 'DELETE',
                headers: {'X-Upload-Token': uploadToken},
            }),
        }),
        // Used only when CATALOG_API_READY in pages/admin/countries/catalogModel.js is true.
        updateCatalog: builder.mutation({
            query: (countries) => ({
                url: `/Catalog/update-countries`,
                method: "PUT",
                body: { countries },
            }),
            invalidatesTags: ['Country'],
        }),
        /** CMS countries and specialties in the shape the catalog editor uses (admin only). */
        getCatalogCountries: builder.query({
            query: () => ({url: `/Catalog/get-countries`}),
            providesTags: provideList('Country'),
        }),
        getAllOtels: builder.query({
            // params: search, status (admin), page, pageSize
            query: listQuery(`/Otels/get-all-otels`),
            providesTags: provideList('Otel'),
        }),
        getOtelsById: builder.query({
            query: (id) => ({
                url: `/Otels/get-otel-by-id/${id}`,
            }),
            providesTags: provideOne('Otel'),
        }),
        putOtels: builder.mutation({
            query: (otel) => ({
                url: `/Otels/update-otel`,
                method: 'PUT',
                body: otel,
            }),
            invalidatesTags: invalidateUpdated('Otel', 'Clinic'),
        }),
        postOtels: builder.mutation({
            query: (data) => ({
                url: `/Otels/create-otel`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Otel', 'Clinic'),
        }),
        deleteOtels: builder.mutation({
            query: (id) => ({
                url: `/Otels/delete-otel/${id}`,
                method: 'DELETE',
            }),
            // Tours lose their link to a deleted hotel (doc: linkedOtel, otels).
            invalidatesTags: invalidateDeleted('Otel', 'Clinic', 'Tour'),
        }),
        getAllCustomerView: builder.query({
            // params: countryId, specialtyId, tourId, type, status (admin), search, page, pageSize
            query: listQuery(`/CustomerView/get-all-customer-views`),
            providesTags: provideList('CustomerView'),
        }),
        /** Same filters as getAllCustomerView, always paged (page 1, pageSize 10 by default). */
        getCustomerViewsByPaging: builder.query({
            query: listQuery(`/CustomerView/get-customer-views-by-paging`),
            providesTags: provideList('CustomerView'),
        }),
        /** { data: total, byType: { text, video } }; same filters, `type` is ignored. */
        countCustomerViews: builder.query({
            query: listQuery(`/CustomerView/count-customer-views`),
            providesTags: [{type: 'CustomerView', id: LIST}],
        }),
        getCustomerViewById: builder.query({
            query: (id) => ({
                url: `/CustomerView/get-customer-view-by-id/${id}`,
            }),
            providesTags: provideOne('CustomerView'),
        }),
        putCustomerView: builder.mutation({
            query: (service) => ({
                url: `/CustomerView/update-customer-view`,
                method: 'PUT',
                body: service,
            }),
            invalidatesTags: invalidateUpdated('CustomerView'),
        }),
        postCustomerView: builder.mutation({
            query: (data) => ({
                url: `/CustomerView/create-customer-view`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('CustomerView'),
        }),
        deleteCustomerView: builder.mutation({
            query: (id) => ({
                url: `/CustomerView/delete-customer-view/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: invalidateDeleted('CustomerView'),
        }),
        getAllTours: builder.query({
            // params: type, search, status (admin), page, pageSize
            query: listQuery(`/Tours/get-all-tours`),
            providesTags: provideList('Tour'),
        }),
        getToursById: builder.query({
            query: (id) => ({
                url: `/Tours/get-tour-by-id/${id}`,
            }),
            providesTags: provideOne('Tour'),
        }),
        putTours: builder.mutation({
            query: (doctor) => ({
                url: `/Tours/update-tour`,
                method: 'PUT',
                body: doctor,
            }),
            invalidatesTags: invalidateUpdated('Tour'),
        }),
        postTours: builder.mutation({
            query: (data) => ({
                url: `/Tours/create-tour`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Tour'),
        }),
        deleteTours: builder.mutation({
            query: (id) => ({
                url: `/Tours/delete-tour/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: invalidateDeleted('Tour'),
        }),
        getAllSanatorium: builder.query({
            // params: city, excludeId, status (admin), search, page, pageSize
            query: listQuery(`/Sanatorium/get-all-sanatoriums`),
            providesTags: provideList('Sanatorium'),
        }),

        getSanatoriumById: builder.query({
            query: (id) => ({
                url: `/Sanatorium/get-sanatorium/${id}`,
            }),
            providesTags: provideOne('Sanatorium'),
        }),
        putSanatorium: builder.mutation({
            query: (sanatorium) => ({
                url: `/Sanatorium/update-sanatorium`,
                method: 'PUT',
                body: sanatorium,
            }),
            invalidatesTags: invalidateUpdated('Sanatorium'),
        }),
        postSanatorium: builder.mutation({
            query: (data) => ({
                url: `/Sanatorium/create-sanatorium`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Sanatorium'),
        }),
        deleteSanatorium: builder.mutation({
            query: (id) => ({
                url: `/Sanatorium/delete-sanatorium/${id}`,
                method: 'DELETE',
            }),
            // Tours lose their link to a deleted sanatorium (linkedSanatoriumId is cleared).
            invalidatesTags: invalidateDeleted('Sanatorium', 'Tour'),
        }),
        getAllCar: builder.query({
            query: () => ({
                url: `/Car/get-all-cars`,
            }),
            providesTags: provideList('Car'),
        }),
        getCarById: builder.query({
            query: (id) => ({
                url: `/Car/get-car-by-id/${id}`,
            }),
            providesTags: provideOne('Car'),
        }),
        putCar: builder.mutation({
            query: (car) => ({
                url: `/Car/update-car`,
                method: 'PUT',
                body: car,
            }),
            invalidatesTags: invalidateUpdated('Car'),
        }),
        postCar: builder.mutation({
            query: (data) => ({
                url: `/Car/create-car`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Car'),
        }),
        deleteCar: builder.mutation({
            query: (id) => ({
                url: `/Car/delete-car/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: invalidateDeleted('Car'),
        }),
        getAllNewspaper: builder.query({
            // params: categoryId, status (admin), search, page, pageSize
            query: listQuery(`/Newspaper/get-all-newspapers`),
            providesTags: provideList('Newspaper'),
        }),
        getNewspaperById: builder.query({
            query: (id) => ({
                url: `/Newspaper/get-newspaper-by-id/${id}`,
            }),
            providesTags: provideOne('Newspaper'),
        }),
        // An article change also changes its category's articleCount.
        putNewspaper: builder.mutation({
            query: (newspaper) => ({
                url: `/Newspaper/update-newspaper`,
                method: 'PUT',
                body: newspaper,
            }),
            invalidatesTags: invalidateUpdated('Newspaper', 'NewspaperCategory'),
        }),
        postNewspaper: builder.mutation({
            query: (data) => ({
                url: `/Newspaper/create-newspaper`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: invalidateList('Newspaper', 'NewspaperCategory'),
        }),
        deleteNewspaper: builder.mutation({
            query: (id) => ({
                url: `/Newspaper/delete-newspaper/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: invalidateDeleted('Newspaper', 'NewspaperCategory'),
        }),

        // --- Blog categories -------------------------------------------------
        getAllNewspaperCategories: builder.query({
            query: () => ({url: `/NewspaperCategory/get-all-newspaper-categories`}),
            providesTags: provideList('NewspaperCategory'),
        }),
        /** form-data. A category change also changes categoryName/categorySlug on its articles. */
        putNewspaperCategory: builder.mutation({
            query: (data) => ({
                url: `/NewspaperCategory/update-newspaper-category`,
                method: 'PUT',
                body: data,
            }),
            invalidatesTags: invalidateUpdated('NewspaperCategory', 'Newspaper'),
        }),

        // --- Countries, specialties, cities ----------------------------------
        // Public pages send no token, so they get active countries only (includeInactive is admin-only).
        getAllCountries: builder.query({
            // params: includeSpecialties, includeInactive (admin)
            query: listQuery(`/Country/get-all-countries`),
            providesTags: provideList('Country'),
        }),
        /** id: GUID, key ("germany") or slug. */
        getCountryById: builder.query({
            query: (id) => ({url: `/Country/get-country-by-id/${encodeURIComponent(id)}`}),
            providesTags: provideOne('Country'),
        }),
        /** JSON { countryId, items: [{ id, sortOrder }] } or { countryId, resetToDefault: true, group? }. */
        reorderSpecialties: builder.mutation({
            query: (body) => ({
                url: `/Specialty/reorder-specialties`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['Country'],
        }),
        getAllCities: builder.query({
            // params: countryId, search, page, pageSize (a select sends neither page nor pageSize)
            query: listQuery(`/City/get-all-cities`),
            providesTags: provideList('City'),
        }),

        // --- Treatment processes ---------------------------------------------
        getAllProcesses: builder.query({
            // params: status (admin)
            query: listQuery(`/Process/get-all-processes`),
            providesTags: provideList('Process'),
        }),
        /** id: GUID, key ("germany") or slug ("treatment-in-germany"). Includes steps[]. */
        getProcessById: builder.query({
            query: (id) => ({url: `/Process/get-process-by-id/${encodeURIComponent(id)}`}),
            providesTags: provideOne('Process'),
        }),
        /** form-data with processId (GUID). */
        postProcessStep: builder.mutation({
            query: (data) => ({
                url: `/Process/create-process-step`,
                method: 'POST',
                body: data,
            }),
            invalidatesTags: ['Process'],
        }),
        /** form-data with the step id. */
        putProcessStep: builder.mutation({
            query: (data) => ({
                url: `/Process/update-process-step`,
                method: 'PUT',
                body: data,
            }),
            invalidatesTags: ['Process'],
        }),
        /** JSON { processId, items: [{ id, sortOrder }] } with every step of the process. */
        reorderProcessSteps: builder.mutation({
            query: (body) => ({
                url: `/Process/reorder-process-steps`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['Process'],
        }),

        // --- Additional services ---------------------------------------------
        getAllAdditionalServices: builder.query({
            // params: includeInactive (admin; without it the admin sees no drafts either)
            query: listQuery(`/AdditionalService/get-all-additional-services`),
            providesTags: provideList('AdditionalService'),
        }),
        /** form-data with the service id (not its key). */
        putAdditionalService: builder.mutation({
            query: (data) => ({
                url: `/AdditionalService/update-additional-service`,
                method: 'PUT',
                body: data,
            }),
            invalidatesTags: invalidateUpdated('AdditionalService'),
        }),
        /** JSON { items: [{ id, sortOrder }] } with every service, drafts included. */
        reorderAdditionalServices: builder.mutation({
            query: (body) => ({
                url: `/AdditionalService/reorder-additional-services`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['AdditionalService'],
        }),

        // --- Pages and contact details ---------------------------------------
        getAllPages: builder.query({
            query: () => ({url: `/Page/get-all-pages`}),
            providesTags: provideList('Page'),
        }),
        /** key: home, about, contact, privacy, or an added page's address. */
        getPageByKey: builder.query({
            query: (key) => ({url: `/Page/get-page-by-key/${encodeURIComponent(key)}`}),
            providesTags: (result, error, key) => [{type: 'Page', id: result?.data?.key ?? key}],
        }),
        /** form-data with key and status (without status the page is published). */
        putPage: builder.mutation({
            query: (data) => ({
                url: `/Page/update-page`,
                method: 'PUT',
                body: data,
            }),
            invalidatesTags: (result, error, body) => {
                const key = body instanceof FormData ? body.get('key') : body?.key;
                return [{type: 'Page', id: LIST}, ...(key ? [{type: 'Page', id: key}] : [])];
            },
        }),
        getContactInfo: builder.query({
            query: () => ({url: `/ContactInfo/get-contact-info`}),
            providesTags: ['ContactInfo'],
        }),
        /** JSON with status (without status the details are published). */
        putContactInfo: builder.mutation({
            query: (body) => ({
                url: `/ContactInfo/update-contact-info`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['ContactInfo', {type: 'Page', id: LIST}, {type: 'Page', id: 'contact'}],
        }),

        // --- Settings ----------------------------------------------------------
        getAllLanguages: builder.query({
            query: () => ({url: `/Language/get-all-languages`}),
            providesTags: provideList('Language'),
        }),
        /** JSON. Changing sortOrder renumbers the other languages too. */
        putLanguage: builder.mutation({
            query: (body) => ({
                url: `/Language/update-language`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['Language'],
        }),
        getAllMetrics: builder.query({
            // params: placement (Home | About); the CMS sends none
            query: listQuery(`/Metric/get-all-metrics`),
            providesTags: provideList('Metric'),
        }),
        /** form-data. Changing sortOrder renumbers the other metrics too. */
        putMetric: builder.mutation({
            query: (data) => ({
                url: `/Metric/update-metric`,
                method: 'PUT',
                body: data,
            }),
            invalidatesTags: ['Metric'],
        }),
        getAllSourceDocuments: builder.query({
            query: () => ({url: `/SourceDocument/get-all-source-documents`}),
            providesTags: provideList('SourceDocument'),
        }),
        getAllSeoSettings: builder.query({
            // params: route ("/about"; "/" for the home page)
            query: listQuery(`/Seo/get-all-seo-settings`),
            providesTags: provideList('Seo'),
        }),
        /** form-data. */
        putSeoSetting: builder.mutation({
            query: (data) => ({
                url: `/Seo/update-seo-setting`,
                method: 'PUT',
                body: data,
            }),
            invalidatesTags: ['Seo'],
        }),
        getAllWhatsAppTemplates: builder.query({
            query: () => ({url: `/WhatsAppTemplate/get-all-whatsapp-templates`}),
            providesTags: provideList('WhatsAppTemplate'),
        }),
        /** JSON. Without status a new text stays a draft. */
        putWhatsAppTemplate: builder.mutation({
            query: (body) => ({
                url: `/WhatsAppTemplate/update-whatsapp-template`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['WhatsAppTemplate'],
        }),

        // --- Team members ("Komandamız") -----------------------------------------
        // Kliniken-API.md Bölmə 6 "Komandamız". With TEAM_API_READY false (features/team/teamApi.js)
        // they answer from a browser copy with the same shapes instead.
        /** params: status (admin). Visitors get published members only, in sortOrder. */
        getAllTeamMembers: builder.query({
            queryFn: (params, api, extra, baseQuery) => (TEAM_API_READY
                ? baseQuery({url: TEAM_URL.list, params: params ?? undefined})
                : teamPreview.list(params, {admin: isAdminPage()})),
            providesTags: provideList('TeamMember'),
        }),
        getTeamMemberById: builder.query({
            queryFn: (id, api, extra, baseQuery) => (TEAM_API_READY ? baseQuery({url: TEAM_URL.one(id)}) : teamPreview.one(id)),
            providesTags: provideOne('TeamMember'),
        }),
        /** form-data: fullName, position*, photo, status, sortOrder. */
        postTeamMember: builder.mutation({
            queryFn: (body, api, extra, baseQuery) => (TEAM_API_READY
                ? baseQuery({url: TEAM_URL.create, method: 'POST', body})
                : teamPreview.create(body)),
            invalidatesTags: invalidateList('TeamMember'),
        }),
        /** form-data: id + what changed ("" clears). A new sortOrder renumbers the others. */
        putTeamMember: builder.mutation({
            queryFn: (body, api, extra, baseQuery) => (TEAM_API_READY
                ? baseQuery({url: TEAM_URL.update, method: 'PUT', body})
                : teamPreview.update(body)),
            invalidatesTags: invalidateUpdated('TeamMember'),
        }),
        deleteTeamMember: builder.mutation({
            queryFn: (id, api, extra, baseQuery) => (TEAM_API_READY
                ? baseQuery({url: TEAM_URL.remove(id), method: 'DELETE'})
                : teamPreview.remove(id)),
            invalidatesTags: invalidateDeleted('TeamMember'),
        }),
        /** JSON { items: [{ id, sortOrder }] }: every member, drafts too, 1…n. */
        reorderTeamMembers: builder.mutation({
            queryFn: (body, api, extra, baseQuery) => (TEAM_API_READY
                ? baseQuery({url: TEAM_URL.reorder, method: 'PUT', body})
                : teamPreview.reorder(body)),
            invalidatesTags: invalidateList('TeamMember'),
        }),

        // --- Site search -------------------------------------------------------
        /** params: query (2–100 chars, trimmed), lang, limit. Response: { totalCount, groups }. */
        search: builder.query({
            query: listQuery(`/Search/search`),
        }),
    }),
})
export const {
    usePostAdminLoginMutation,

    useGetAllCategoryQuery,
    useGetCategoryByIdQuery,
    usePutCategoryMutation,
    useDeleteCategoryMutation,
    usePostCategoryMutation,
    useGetClinicByCategoryQuery,

    useGetAllClinicQuery,
    useGetClinicByIdQuery,
    usePutClinicMutation,
    useDeleteClinicMutation,
    usePostClinicMutation,
    useGetAllCarQuery,
    useGetCarByIdQuery,
    usePutCarMutation,
    useDeleteCarMutation,
    usePostCarMutation,
    useGetAllSanatoriumQuery,
    useGetSanatoriumByIdQuery,
    usePutSanatoriumMutation,
    useDeleteSanatoriumMutation,
    usePostSanatoriumMutation,

    useGetAllNewspaperQuery,
    useGetNewspaperByIdQuery,
    usePutNewspaperMutation,
    useDeleteNewspaperMutation,
    usePostNewspaperMutation,

    useGetAllDoctorsQuery,
    useGetDoctorsByIdQuery,
    usePutDoctorsMutation,
    useDeleteDoctorsMutation,
    usePostDoctorsMutation,

    useGetAllServiceQuery,
    useGetServiceByIdQuery,
    usePutServiceMutation,
    useDeleteServiceMutation,
    usePostServiceMutation,

    usePostContactMutation,
    usePostContactClinicMutation,
    usePostContactSanatoriumMutation,
    usePostContactTourMutation,
    usePostContactServiceMutation,
    useGetAllContactQuery,
    useUpdateContactStatusMutation,
    useUpdateCatalogMutation,

    useGetAllOtelsQuery,
    useGetOtelsByIdQuery,
    usePutOtelsMutation,
    useDeleteOtelsMutation,
    usePostOtelsMutation,
    useLazyGetServiceByIdQuery,

    useGetAllCustomerViewQuery,
    useGetCustomerViewByIdQuery,
    usePutCustomerViewMutation,
    useDeleteCustomerViewMutation,
    usePostCustomerViewMutation,

    useGetAllToursQuery,
    useGetToursByIdQuery,
    usePutToursMutation,
    useDeleteToursMutation,
    usePostToursMutation,

    useGetContactByIdQuery,
    useDeleteContactDocumentMutation,
    useGetCatalogCountriesQuery,

    useGetCustomerViewsByPagingQuery,
    useCountCustomerViewsQuery,

    useGetAllNewspaperCategoriesQuery,
    usePutNewspaperCategoryMutation,

    useGetAllCountriesQuery,
    useGetCountryByIdQuery,
    useReorderSpecialtiesMutation,
    useGetAllCitiesQuery,

    useGetAllProcessesQuery,
    useGetProcessByIdQuery,
    usePostProcessStepMutation,
    usePutProcessStepMutation,
    useReorderProcessStepsMutation,

    useGetAllAdditionalServicesQuery,
    usePutAdditionalServiceMutation,
    useReorderAdditionalServicesMutation,

    useGetAllPagesQuery,
    useGetPageByKeyQuery,
    usePutPageMutation,
    useGetContactInfoQuery,
    usePutContactInfoMutation,

    useGetAllLanguagesQuery,
    usePutLanguageMutation,
    useGetAllMetricsQuery,
    usePutMetricMutation,
    useGetAllSourceDocumentsQuery,
    useGetAllSeoSettingsQuery,
    usePutSeoSettingMutation,
    useGetAllWhatsAppTemplatesQuery,
    usePutWhatsAppTemplateMutation,

    useGetAllTeamMembersQuery,
    useGetTeamMemberByIdQuery,
    usePostTeamMemberMutation,
    usePutTeamMemberMutation,
    useDeleteTeamMemberMutation,
    useReorderTeamMembersMutation,

    useSearchQuery,
    useLazySearchQuery,
} = userApi