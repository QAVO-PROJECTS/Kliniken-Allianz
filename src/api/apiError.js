/**
 * One shape for every API failure (Kliniken-API.md §3 "Xətalar").
 *
 * Backend error body: { statusCode, error: string | string[], errors?: [{ field, message }] }.
 * - 401 has an empty body (token missing or expired).
 * - 413 may arrive as a dropped connection instead of a response.
 * - Server messages are in Azerbaijani: the CMS shows them as they are, public pages
 *   pick their own translation by `kind` and by the keys of `fieldErrors`.
 *
 * Works with RTK Query errors (`error` from a hook, or the value `unwrap()` throws)
 * and with plain fetch/XHR results shaped as { status, data }.
 */

export const API_ERROR_KIND = Object.freeze({
    NETWORK: "network",
    TIMEOUT: "timeout",
    UNAUTHORIZED: "unauthorized",
    NOT_FOUND: "notFound",
    TOO_LARGE: "tooLarge",
    RATE_LIMIT: "rateLimit",
    VALIDATION: "validation",
    SERVER: "server",
    UNKNOWN: "unknown",
});

/** Azerbaijani fallback texts, used when the server sends no message of its own. */
export const API_ERROR_TEXT = Object.freeze({
    [API_ERROR_KIND.NETWORK]: "Serverlə əlaqə qurulmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.",
    [API_ERROR_KIND.TIMEOUT]: "Server vaxtında cavab vermədi. Zəhmət olmasa, yenidən cəhd edin.",
    [API_ERROR_KIND.UNAUTHORIZED]: "Sessiyanın vaxtı bitib. Zəhmət olmasa, yenidən daxil olun.",
    [API_ERROR_KIND.NOT_FOUND]: "Məlumat tapılmadı.",
    [API_ERROR_KIND.TOO_LARGE]: "Faylın həcmi çox böyükdür.",
    [API_ERROR_KIND.RATE_LIMIT]: "Çox sayda sorğu göndərildi. Zəhmət olmasa, bir az sonra yenidən cəhd edin!",
    [API_ERROR_KIND.VALIDATION]: "Məlumatları yoxlayıb yenidən cəhd edin.",
    [API_ERROR_KIND.SERVER]: "Serverdə xəta baş verdi. Zəhmət olmasa, bir az sonra yenidən cəhd edin.",
    [API_ERROR_KIND.UNKNOWN]: "Gözlənilməz xəta baş verdi. Zəhmət olmasa, yenidən cəhd edin.",
});

const kindOfStatus = (status) => {
    if (status === 401 || status === 403) return API_ERROR_KIND.UNAUTHORIZED;
    if (status === 404) return API_ERROR_KIND.NOT_FOUND;
    if (status === 413) return API_ERROR_KIND.TOO_LARGE;
    if (status === 429) return API_ERROR_KIND.RATE_LIMIT;
    if (status >= 500) return API_ERROR_KIND.SERVER;
    if (status >= 400) return API_ERROR_KIND.VALIDATION;
    return API_ERROR_KIND.UNKNOWN;
};

const toText = (value) => {
    if (typeof value === "string") return value.trim();
    if (Array.isArray(value)) return value.map(toText).filter(Boolean).join(" ");
    return "";
};

/** Lower-cases the first letter so "Name" (ASP.NET) and "name" (doc) land on the same key. */
const fieldKey = (field) => {
    const key = String(field ?? "").trim();
    return key ? key.charAt(0).toLowerCase() + key.slice(1) : "";
};

/**
 * `errors` as the doc describes it: [{ field, message }].
 * Also accepts the ASP.NET ProblemDetails form { Field: ["message", ...] } (model binding errors).
 */
const toFieldErrors = (errors) => {
    const out = {};
    const add = (field, message) => {
        const key = fieldKey(field);
        const text = toText(message);
        if (!key || !text) return;
        out[key] = out[key] ? `${out[key]} ${text}` : text;
    };
    if (Array.isArray(errors)) {
        errors.forEach((item) => add(item?.field, item?.message));
    } else if (errors && typeof errors === "object") {
        Object.entries(errors).forEach(([field, messages]) => add(field.replace(/^\$\./, ""), messages));
    }
    return out;
};

/**
 * @returns {{ status: number|string|null, kind: string, message: string, serverMessage: string,
 *             fieldErrors: Record<string, string> }}
 *   message       – text to show: the server's text, or the fallback for `kind`
 *   serverMessage – the server's own text ("" when it sent none)
 *   fieldErrors   – { camelCaseField: message } from errors[]
 */
export function parseApiError(error) {
    const err = error?.error && typeof error.error === "object" && "status" in error.error ? error.error : error;
    const rawStatus = err?.status ?? null;
    let status = rawStatus;
    let kind;

    if (rawStatus === "FETCH_ERROR") kind = API_ERROR_KIND.NETWORK;
    else if (rawStatus === "TIMEOUT_ERROR") kind = API_ERROR_KIND.TIMEOUT;
    else if (rawStatus === "PARSING_ERROR") {
        // Non-JSON body: 401 with an empty body, an HTML error page, a proxy 413...
        status = err?.originalStatus ?? null;
        kind = typeof status === "number" ? kindOfStatus(status) : API_ERROR_KIND.UNKNOWN;
    } else if (typeof rawStatus === "number") kind = kindOfStatus(rawStatus);
    else if (err instanceof TypeError) kind = API_ERROR_KIND.NETWORK; // fetch() rejected
    else kind = API_ERROR_KIND.UNKNOWN;

    const data = rawStatus === "PARSING_ERROR" ? null : err?.data;
    const body = data && typeof data === "object" ? data : null;
    const fieldErrors = toFieldErrors(body?.errors);
    const serverMessage =
        toText(body?.error) ||
        toText(body?.message) ||
        toText(body?.title) ||
        (typeof data === "string" && data.length < 300 && !/^\s*</.test(data) ? data.trim() : "") ||
        Object.values(fieldErrors).join(" ");

    return {
        status,
        kind,
        message: serverMessage || API_ERROR_TEXT[kind],
        serverMessage,
        fieldErrors,
    };
}

/** True when the request can be repeated later as it is (network trouble, timeout, 5xx). */
export const isRetryableError = ({ kind }) =>
    kind === API_ERROR_KIND.NETWORK || kind === API_ERROR_KIND.TIMEOUT || kind === API_ERROR_KIND.SERVER;
