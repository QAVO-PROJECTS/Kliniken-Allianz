import { NavLink } from "react-router-dom";
import { useGetAllOtelsQuery } from "../../../api/userApi.js";
import { GROUP_KEYS } from "./servicesModel.js";
import "../../../components/ds/ds.scss";

/** Figma: the two lists of "Əlavə xidmətlər" share one page with tabs. */
function ExtrasTabs() {
    const { data } = useGetAllOtelsQuery();
    const hotels = Array.isArray(data?.data) ? data.data.length : null;
    return (
        <nav className="ds-tabs cms-extras-tabs" aria-label="Əlavə xidmətlər bölmələri">
            <NavLink to="/admin/additional-services" end className="ds-tabs__tab">Əlavə xidmətlər · {GROUP_KEYS.length}</NavLink>
            <NavLink to="/admin/hotels" className="ds-tabs__tab">Otellər{hotels !== null ? ` · ${hotels}` : ""}</NavLink>
        </nav>
    );
}

export default ExtrasTabs;
