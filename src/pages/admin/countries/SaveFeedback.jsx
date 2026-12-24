export { default as SavedAlert } from "../../../components/admin/cms/SavedAlert.jsx";
import { CATALOG_API_READY } from "./catalogModel.js";

export function PreviewAlert() {
    if (CATALOG_API_READY) return null;
    return (
        <div className="cms-alert cms-alert--warning">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="7.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M9 5.25V9.75M9 12.375V12.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <div>
                <strong>Yalnız önizləmə</strong>
                <p>Backend-də bu bölmənin API-si hələ yoxdur. Siyahı saytın hazırkı məzmunundan götürülüb; dəyişiklikləri sınaya bilərsiniz, amma onlar yadda saxlanmır.</p>
            </div>
        </div>
    );
}

/** The catalog could not be loaded (GET /Catalog/get-countries failed). `card`: a page of its own. */
export function LoadError({ card = false, onRetry, busy = false }) {
    const Heading = card ? "h1" : "h2";
    return (
        <div className={`${card ? "cms-card " : ""}cms-empty`} role="alert">
            <Heading>Ölkələri yükləmək alınmadı</Heading>
            <p>Server cavab vermədi. Bir az sonra yenidən cəhd edin.</p>
            <button type="button" className="cms-btn cms-btn--outline" onClick={() => onRetry()} disabled={busy}>Yenidən yüklə</button>
        </div>
    );
}
