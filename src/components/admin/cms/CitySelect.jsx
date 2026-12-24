import { useGetAllCitiesQuery } from "../../../api/userApi.js";
import { ChevronDownIcon } from "../CmsIcons.jsx";

/**
 * Figma "Field · Şəhər" control (clinic 230:37192, sanatorium 232:39075, hotel 237:45448):
 * the cities of one country from GET /City/get-all-cities, alphabetical. No page or
 * pageSize is sent, so the whole list comes back. The value is the city id, sent as
 * `cityId`; "" clears it. A new `countryId` loads that country's list.
 *
 * `current` names the saved city while the list loads, or when the saved id is not
 * in the list, so the select never shows a wrong city. `optionLabel(name)` formats
 * the options (the sanatorium form shows "Azərbaycan · Bakı").
 */
function CitySelect({ id, countryId, value, onChange, current = "", optionLabel = (name) => name, required, invalid, describedBy }) {
    const { data, isFetching, isError } = useGetAllCitiesQuery({ countryId }, { skip: !countryId });
    const cities = countryId && Array.isArray(data?.data) ? data.data : [];
    const listed = !value || cities.some((c) => c.id === value);
    const placeholder = !countryId ? "Əvvəlcə ölkə seçin"
        : isFetching ? "Yüklənir…"
            : isError ? "Şəhərləri yükləmək alınmadı"
                : "Şəhər seçin";

    return (
        <span className="cms-select">
            <select id={id} value={value} onChange={(e) => onChange(e.target.value)} disabled={!countryId}
                aria-required={required || undefined} aria-invalid={invalid || undefined}
                aria-describedby={describedBy} aria-busy={isFetching || undefined}>
                <option value="">{placeholder}</option>
                {!listed && <option value={value}>{optionLabel(current || "Seçilmiş şəhər")}</option>}
                {cities.map((c) => <option key={c.id} value={c.id}>{optionLabel(c.name || c.nameEng)}</option>)}
            </select>
            <ChevronDownIcon size={16} />
        </span>
    );
}

export default CitySelect;
