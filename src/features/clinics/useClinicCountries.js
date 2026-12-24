import { useGetAllClinicQuery } from '../../api/userApi.js';
import { COUNTRIES } from '../../config/countries.js';
import { orderCountries, useCountryOrder } from '../site/countryOrder.js';

/** Cards per country on the home page; the same request tells the catalog which tabs to show. */
export const CLINIC_PREVIEW = 3;

/**
 * The first clinics of each V2 country, one request per country
 * (GET /Clinic/get-all-clinics?countryId=…&pageSize=3, in sortOrder), instead of the
 * whole list. The home page shows them; both pages give a tab only to countries
 * that have clinics. The arguments are the same on both pages, so RTK shares the cache.
 */
export function useClinicCountries() {
    const germany = useGetAllClinicQuery({ countryId: 'germany', pageSize: CLINIC_PREVIEW });
    const turkey = useGetAllClinicQuery({ countryId: 'turkey', pageSize: CLINIC_PREVIEW });
    const azerbaijan = useGetAllClinicQuery({ countryId: 'azerbaijan', pageSize: CLINIC_PREVIEW });
    const byKey = { germany, turkey, azerbaijan };
    const order = useCountryOrder();
    const queries = COUNTRIES.map((c) => byKey[c.key]).filter(Boolean);

    const lists = Object.fromEntries(COUNTRIES.map((c) => [c.key, Array.isArray(byKey[c.key]?.data?.data) ? byKey[c.key].data.data : []]));
    return {
        lists,
        // Tabs in the CMS country order.
        withClinics: orderCountries(COUNTRIES.filter((c) => lists[c.key].length > 0), order, { hideMissing: false }),
        isLoading: queries.some((q) => q.isLoading),
        isError: queries.length > 0 && queries.every((q) => q.isError),
        refetch: () => queries.forEach((q) => q.refetch()),
    };
}

export default useClinicCountries;
