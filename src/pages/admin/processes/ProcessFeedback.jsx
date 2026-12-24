import { PROCESS_API_READY } from "./processModel.js";

/** Same "preview only" notice as the countries section (hidden now that the API is wired). */
export function PreviewAlert() {
    if (PROCESS_API_READY) return null;
    return (
        <div className="cms-alert cms-alert--warning">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="7.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M9 5.25V9.75M9 12.375V12.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <div>
                <strong>Yalnız önizləmə</strong>
                <p>Backend-də proseslərin API-si hələ yoxdur. Addımlar saytın hazırkı məzmunundan götürülüb; dəyişiklikləri sınaya bilərsiniz, amma onlar yadda saxlanmır.</p>
            </div>
        </div>
    );
}

/** get-all-processes / get-process-by-id failed: a card of its own with a retry. */
export function LoadError({ title, onRetry, busy = false }) {
    return (
        <div className="cms-card cms-empty" role="alert">
            <h2>{title}</h2>
            <p>Bağlantını yoxlayın və yenidən cəhd edin.</p>
            <button type="button" className="cms-btn cms-btn--outline" onClick={() => onRetry()} disabled={busy}>Yenidən yüklə</button>
        </div>
    );
}
