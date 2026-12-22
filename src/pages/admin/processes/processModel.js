import { useEffect, useSyncExternalStore } from "react";
import i18n from "../../../i18n/index.js";
import { PROCESSES } from "../../../config/processes.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";

/**
 * Treatment processes (Figma "08 · Proseslər"). No backend API yet: the public
 * pages read config/processes.js and the "processV2.*" translations, so the
 * CMS starts from exactly those. Edits stay a draft in this tab until the API
 * exists (PROCESS_API_READY). Duration and requirements are not on the site
 * at all (design note: only approved text), so they start empty.
 */
export const PROCESS_API_READY = false;
export const BLOCKED_REASON = "Yadda saxlama backend-də endpoint əlavə olunandan sonra aktiv olacaq.";

const texts = (key, opts) => Object.fromEntries(CMS_LOCALES.map((lng) => [lng, i18n.exists(key, { lng }) ? i18n.t(key, { lng, ...opts }) : ""]));
const empty = () => Object.fromEntries(CMS_LOCALES.map((l) => [l, ""]));

export const buildSeed = () => PROCESSES.map((p) => ({
    key: p.key,
    slug: p.slug,
    path: p.path,
    image: p.stepImage,
    titles: texts(`nav.${p.navKey}`),
    steps: p.steps.map((s) => ({
        id: s,
        active: true,
        titles: texts(`processV2.steps.${s}`),
        explanations: texts(`processV2.explanations.${p.key}.${s}`),
        durations: empty(),
        requirements: empty(),
    })),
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

export const processes = {
    update(fn, change) { state = { ...state, draft: fn(structuredClone(state.draft)), change }; emit(); },
    reset() { state = { ...state, draft: structuredClone(state.saved), change: "" }; emit(); },
    commit() { state = { ...state, saved: structuredClone(state.draft), change: "" }; emit(); },
};

export const useProcesses = () => {
    useEffect(init, []);
    const snap = useSyncExternalStore(subscribe, () => state);
    const dirty = Boolean(snap.saved) && JSON.stringify(snap.saved) !== JSON.stringify(snap.draft);
    return { ...snap, ready: Boolean(snap.draft), dirty };
};

export const newStep = () => ({
    id: `new-${Date.now()}`,
    active: true,
    isNew: true,
    titles: empty(),
    explanations: empty(),
    durations: empty(),
    requirements: empty(),
});
