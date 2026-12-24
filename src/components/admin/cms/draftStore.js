import { useEffect, useSyncExternalStore } from "react";
import i18n from "../../../i18n/index.js";
import { CMS_LOCALES } from "./locales.js";

/**
 * A module-level draft for a CMS section: seeded from what the public site
 * renders today (config + translations), edited in this browser tab, reset on
 * "Ləğv et". `buildSeed` runs once all four content languages are loaded.
 *
 * API mode: `replace(data)` swaps both the saved copy and the draft for what the
 * server returned (after loading, and with the response `data` after each save).
 * The seed then never overwrites it; it only fills the editor while the request
 * is pending or when it fails.
 */
export function createDraftStore(buildSeed) {
    let state = { saved: null, draft: null, change: "", source: null };
    const listeners = new Set();
    const emit = () => listeners.forEach((l) => l());
    const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
    let loading = null;
    const init = () => {
        if (state.saved || loading) return;
        loading = i18n.loadLanguages(CMS_LOCALES).then(() => {
            if (state.source === "api") return;
            const seed = buildSeed();
            state = { saved: seed, draft: structuredClone(seed), change: "", source: "seed" };
            emit();
        });
    };
    const store = {
        update(fn, change) { state = { ...state, draft: fn(structuredClone(state.draft)), change }; emit(); },
        reset() { state = { ...state, draft: structuredClone(state.saved), change: "" }; emit(); },
        replace(next, change = "") { state = { saved: next, draft: structuredClone(next), change, source: "api" }; emit(); },
        /** True once replace() has run: the editor shows server data, not the seed. */
        get fromApi() { return state.source === "api"; },
    };
    const useStore = () => {
        useEffect(init, []);
        const snap = useSyncExternalStore(subscribe, () => state);
        const dirty = Boolean(snap.saved) && JSON.stringify(snap.saved) !== JSON.stringify(snap.draft);
        return { ...snap, ready: Boolean(snap.draft), dirty, fromApi: snap.source === "api" };
    };
    return { store, useStore };
}

/** { az, ru, en, ar } for a translation key ("" where the language has none). */
export const localeTexts = (key, opts) =>
    Object.fromEntries(CMS_LOCALES.map((lng) => [lng, i18n.exists(key, { lng }) ? i18n.t(key, { lng, ...opts }) : ""]));
