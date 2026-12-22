/** Content languages edited in the CMS (stored decision: AZ, RU, EN, AR everywhere). */
export const CMS_LOCALES = ["az", "ru", "en", "ar"];

/** "RU, EN gözləyir" style summary, or "" when every locale is filled. */
export const missingLocales = (values = {}, locales = CMS_LOCALES) => {
    const missing = locales.filter((lng) => !String(values[lng] ?? "").trim()).map((l) => l.toUpperCase());
    return missing.length ? `${missing.join(", ")} gözləyir` : "";
};
