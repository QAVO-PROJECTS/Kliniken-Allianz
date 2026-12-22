import { PROCESS_API_READY } from "./processModel.js";

/** Same "preview only" notice as the countries section. */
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
