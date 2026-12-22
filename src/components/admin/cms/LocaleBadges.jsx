import { TickIcon } from "../CmsIcons.jsx";
import { CMS_LOCALES } from "./locales.js";

/** Figma "Locale Badge": green with a tick when the text exists, dashed grey when empty. */
function LocaleBadges({ values = {}, locales = CMS_LOCALES }) {
    return (
        <span className="cms-locales">
            {locales.map((lng) => {
                const done = Boolean(String(values[lng] ?? "").trim());
                return (
                    <span key={lng} className={`cms-locale${done ? " is-done" : ""}`}>
                        {done && <TickIcon size={12} />}
                        {lng.toUpperCase()}
                        <span className="visually-hidden">{done ? " hazırdır" : " boşdur"}</span>
                    </span>
                );
            })}
        </span>
    );
}

export default LocaleBadges;
