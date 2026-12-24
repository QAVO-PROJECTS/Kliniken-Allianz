import { Link } from "react-router-dom";

/** Unknown /admin/* address: stays inside the CMS shell instead of the public 404. */
function AdminNotFound() {
    return (
        <div className="cms-page">
            <title>Səhifə tapılmadı | Kliniken Allianz CMS</title>
            <div className="cms-card cms-empty">
                <h1>Səhifə tapılmadı</h1>
                <p>Bu ünvanda CMS bölməsi yoxdur. Menyudan bölmə seçin.</p>
                <Link to="/admin/inquiries" className="cms-btn cms-btn--outline">Müraciətlərə keç</Link>
            </div>
        </div>
    );
}

export default AdminNotFound;
