import { NavLink } from "react-router-dom";
import { useGetAllAdditionalServicesQuery, useGetAllOtelsQuery } from "../../../api/userApi.js";
import { GROUP_KEYS, LIST_ARGS } from "./servicesModel.js";
import "../../../components/ds/ds.scss";

/** Figma: the two lists of "Əlavə xidmətlər" share one page with tabs. */
function ExtrasTabs() {
    const { data } = useGetAllOtelsQuery();
    const { data: servicesData } = useGetAllAdditionalServicesQuery(LIST_ARGS);
    const hotels = Array.isArray(data?.data) ? data.data.length : null;
    // The API's count once the list is in; until then the six services the backend starts with.
    const services = Array.isArray(servicesData?.data) ? servicesData.data.length : GROUP_KEYS.length;
    return (
        <nav className="ds-tabs cms-extras-tabs" aria-label="Əlavə xidmətlər bölmələri">
            <NavLink to="/admin/additional-services" end className="ds-tabs__tab">Əlavə xidmətlər · {services}</NavLink>
            <NavLink to="/admin/hotels" className="ds-tabs__tab">Otellər{hotels !== null ? ` · ${hotels}` : ""}</NavLink>
        </nav>
    );
}

export default ExtrasTabs;
