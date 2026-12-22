import "../ds/ds.scss";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

/**
 * Temporary: the V2 menu has one "Klinikalar" item, while V1 keeps two lists.
 * Goes away with the V2 clinics page and its country filter.
 */
function ClinicCountryTabs() {
    const { t } = useTranslation();
    return (
        <nav className="ds-tabs cms-clinic-tabs" aria-label="Klinika siyahıları">
            <NavLink to="/admin/clinic" className="ds-tabs__tab">{t("adminPanel.leftBar.menu.clinic")}</NavLink>
            <NavLink to="/admin/germany-clinic" className="ds-tabs__tab">{t("adminPanel.leftBar.menu.clinicGermany")}</NavLink>
        </nav>
    );
}

export default ClinicCountryTabs;
