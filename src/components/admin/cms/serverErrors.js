import { API_ERROR_KIND, parseApiError } from "../../../api/apiError.js";

const sentence = (text) => {
    const t = String(text ?? "").trim();
    return !t || /[.!?…]$/.test(t) ? t : `${t}.`;
};

/**
 * A failed save, for a CMS form. `fieldMap` maps the API's field names (errors[].field,
 * first letter lower-cased) to the form's own error keys. Returns:
 *   fields  – { formKey: message } for the fields the form shows
 *   failure – one text for the summary when no field was named ("" otherwise)
 * Messages for unknown fields go to `fields.server`, so they still reach the summary.
 */
export function serverErrors(error, fieldMap) {
    const parsed = parseApiError(error);
    const fields = {};
    Object.entries(parsed.fieldErrors).forEach(([field, message]) => {
        const key = fieldMap[field] ?? "server";
        fields[key] = fields[key] ? `${fields[key]} ${message}` : message;
    });
    if (Object.keys(fields).length) return { parsed, fields, failure: "" };

    const kept = "Daxil etdiyiniz məlumat silinməyib.";
    const serverDown = parsed.kind === API_ERROR_KIND.SERVER || parsed.kind === API_ERROR_KIND.UNKNOWN;
    const text = serverDown || !parsed.message
        ? "Server dəyişikliyi qəbul etmədi. Bir az sonra yenidən cəhd edin."
        : parsed.message;
    return { parsed, fields, failure: `${sentence(text)} ${kept}` };
}
