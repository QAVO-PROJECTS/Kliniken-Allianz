import { API_URL } from "../../../api/userApi.js";
import { clearToken, getValidToken } from "../../../features/auth/authStorage.js";

/**
 * Downloads a document attached to an inquiry (GET /Contact/download-contact-document/{id}).
 * The file is not at a public URL: it needs the admin token, so it is fetched as a blob
 * rather than linked. Not RTK Query: a blob must not sit in the store. Every download is
 * logged by the server, so this runs only when the button is pressed.
 *
 * @param {{ id: string, name: string }} file  an entry of toInquiry().files
 * @throws {Error} message "401", "404", … (401 also signs the admin out)
 */
export async function downloadDocument(file) {
    const token = getValidToken();
    const res = await fetch(`${API_URL}/Contact/download-contact-document/${file.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.status === 401) {
        clearToken();
        window.location.assign("/admin/login");
        throw new Error("401");
    }
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    // The name comes from documents[].fileName: Content-Disposition is not readable from JS.
    const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
