/** Image uploads accepted by the CMS media fields. */
export const MAX_IMAGE_MB = 10;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** YouTube video id from a watch / share / embed URL, or "". */
export const youtubeId = (url) => {
    const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
    return m ? m[1] : "";
};
