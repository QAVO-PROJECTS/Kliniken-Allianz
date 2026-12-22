import { useEffect, useSyncExternalStore } from "react";
import i18n from "../../../i18n/index.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";

/**
 * "Əlavə xidmətlər" service groups (Figma "09"). No backend API: the public
 * /services/additional page renders six fixed groups from the
 * "additionalV2.services.*" translations, so the CMS starts from those. Edits
 * stay a draft in this tab until the API exists.
 */
export const GROUPS_API_READY = false;
export const BLOCKED_REASON = "Yadda saxlama backend-də endpoint əlavə olunandan sonra aktiv olacaq.";
export const GROUP_KEYS = ["visa", "transfer", "hotel", "interpreter", "escort", "translation"];

const texts = (key) => Object.fromEntries(CMS_LOCALES.map((lng) => [lng, i18n.exists(key, { lng }) ? i18n.t(key, { lng }) : ""]));
const buildSeed = () => GROUP_KEYS.map((key) => ({
    key,
    active: true,
    titles: texts(`additionalV2.services.${key}.title`),
    descriptions: texts(`additionalV2.services.${key}.description`),
}));

let state = { saved: null, draft: null, change: "" };
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
let loading = null;
const init = () => {
    if (state.saved || loading) return;
    loading = i18n.loadLanguages(CMS_LOCALES).then(() => {
        const seed = buildSeed();
        state = { saved: seed, draft: structuredClone(seed), change: "" };
        emit();
    });
};

export const groups = {
    update(fn, change) { state = { ...state, draft: fn(structuredClone(state.draft)), change }; emit(); },
    reset() { state = { ...state, draft: structuredClone(state.saved), change: "" }; emit(); },
};

export const useGroups = () => {
    useEffect(init, []);
    const snap = useSyncExternalStore(subscribe, () => state);
    const dirty = Boolean(snap.saved) && JSON.stringify(snap.saved) !== JSON.stringify(snap.draft);
    return { ...snap, ready: Boolean(snap.draft), dirty };
};
