/** Image uploads accepted by the CMS media fields. */
export const MAX_IMAGE_MB = 10;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Alt text limit per language (API: "Alt ən çox 300 simvol ola bilər!"). */
export const ALT_MAX = 300;

/** YouTube video id from a watch / share / embed URL, or "". */
export const youtubeId = (url) => {
    const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
    return m ? m[1] : "";
};
