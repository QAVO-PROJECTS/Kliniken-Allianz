import { useEffect, useSyncExternalStore } from "react";
import i18n from "../../../i18n/index.js";
import { CMS_LOCALES } from "./locales.js";

/**
 * A module-level draft for CMS sections that have no backend API yet: seeded
 * from what the public site renders today (config + translations), edited in
 * this browser tab, reset on "Ləğv et". `buildSeed` runs once all four content
 * languages are loaded.
 */
export function createDraftStore(buildSeed) {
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
    const store = {
        update(fn, change) { state = { ...state, draft: fn(structuredClone(state.draft)), change }; emit(); },
        reset() { state = { ...state, draft: structuredClone(state.saved), change: "" }; emit(); },
    };
    const useStore = () => {
        useEffect(init, []);
        const snap = useSyncExternalStore(subscribe, () => state);
        const dirty = Boolean(snap.saved) && JSON.stringify(snap.saved) !== JSON.stringify(snap.draft);
        return { ...snap, ready: Boolean(snap.draft), dirty };
    };
    return { store, useStore };
}

/** { az, ru, en, ar } for a translation key ("" where the language has none). */
export const localeTexts = (key, opts) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, i18n.exists(key, { lng }) ? i18n.t(key, { lng, ...opts }) : ""]));
