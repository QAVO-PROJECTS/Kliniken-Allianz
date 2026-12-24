import { API_URL } from '../../api/userApi.js';

/**
 * Medical documents of an inquiry (Kliniken-API.md, Bölmə 1 "Sənədli formanın axını"):
 * each file is uploaded as soon as it is picked; the first response's uploadToken goes
 * with every later file of the same form, and with documentIds on submit.
 * XMLHttpRequest, not fetch: fetch reports no upload progress.
 *
 * @returns {{ promise: Promise<{ id, fileName, size, contentType, uploadToken, expiresAt }>, abort: () => void }}
 *   The promise rejects with { status, data } (the shape parseApiError reads), or with
 *   { status: 'FETCH_ERROR' } when the connection fails, or { aborted: true }.
 */
export function uploadContactDocument(file, uploadToken, onProgress) {
    const xhr = new XMLHttpRequest();
    const promise = new Promise((resolve, reject) => {
        const fd = new FormData();
        fd.append('file', file);
        if (uploadToken) fd.append('uploadToken', uploadToken);
        xhr.open('POST', `${API_URL}/Contact/upload-contact-document`);
        xhr.responseType = 'json';
        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
            if (xhr.status === 201 || xhr.status === 200) resolve(xhr.response?.data);
            else reject({ status: xhr.status, data: xhr.response });
        };
        xhr.onerror = () => reject({ status: 'FETCH_ERROR' });
        xhr.onabort = () => reject({ aborted: true });
        xhr.send(fd);
    });
    return { promise, abort: () => xhr.abort() };
}

/**
 * One id per form, repeated on every retry so a lost response never creates a second
 * inquiry. crypto.randomUUID needs a secure context (https or localhost); a phone that
 * opens the dev server by its LAN IP has only getRandomValues.
 */
export function newClientRequestId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
