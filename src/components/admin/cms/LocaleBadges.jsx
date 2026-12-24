import { TickIcon } from "../CmsIcons.jsx";
import { CMS_LOCALES } from "./locales.js";

/**
 * Figma "Locale Badge": green with a tick when the text exists, dashed grey when empty.
 * `status` (the API's translations: { az: "Complete" | "Partial" | "Empty" }) can stand in
 * for `values`: only Complete is green; Partial says so in its tooltip and to screen readers.
 */
function LocaleBadges({ values = {}, status, locales = CMS_LOCALES }) {
    return (
        <span className="cms-locales">
            {locales.map((lng) => {
                const state = status ? status[lng] : String(values[lng] ?? "").trim() ? "Complete" : "Empty";
                const done = state === "Complete";
                const partial = state === "Partial";
                return (
                    <span key={lng} className={`cms-locale${done ? " is-done" : ""}`} title={partial ? "Qismən tərcümə olunub" : undefined}>
                        {done && <TickIcon size={12} />}
                        {lng.toUpperCase()}
                        <span className="visually-hidden">{done ? " hazırdır" : partial ? " qismən hazırdır" : " boşdur"}</span>
                    </span>
                );
            })}
        </span>
    );
}

export default LocaleBadges;
