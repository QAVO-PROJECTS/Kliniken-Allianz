import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useGetAllProcessesQuery, useGetProcessByIdQuery } from "../../../api/userApi.js";
import { parseApiError } from "../../../api/apiError.js";
import { SUFFIX, appendChanged, appendText } from "../../../components/admin/cms/apiForm.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { PROCESS_IMAGES } from "../../../config/mediaUrls.js";
import { PROCESSES } from "../../../config/processes.js";
import { countryName } from "../clinics/clinicModel.js";
import { pad2 } from "../countries/catalogModel.js";

/**
 * Treatment processes (Figma "08 · Proseslər") on the Process API (Kliniken-API.md, Bölmə 2).
 * The list reads get-all-processes (no steps there: stepCount counts the active ones); the
 * editor reads get-process-by-id/{key}, which with the admin token also returns switched-off
 * steps. Step edits stay a draft per process (it survives a visit to the list) until
 * "Yadda saxla" runs the doc's sequence: create the new steps → update the changed ones →
 * reorder all of them when the order changed → reload. The process itself (title, photo,
 * status) has no CMS fields, so update-process is not used; nor are the delete endpoints
 * (the design switches a step off instead).
 */
export const PROCESS_API_READY = true;

/** Editor field → API field, and the doc's length limits. */
const FIELDS = { titles: "title", explanations: "description", durations: "duration", requirements: "requirements" };
const LIMITS = { titles: 200, explanations: 2000, durations: 200, requirements: 2000 };
const NAMES = {
    title: "Başlıq", description: "İzah", duration: "Müddət", requirements: "Tələblər", imageAlt: "Fotonun alt mətni",
    image: "Foto", isActive: "Aktiv", sortOrder: "Sıra", items: "Sıra", processId: "Proses",
};
const LANG = { az: "AZ", ru: "RU", en: "EN", ar: "AR" };
const LANG_OF_SUFFIX = { "": "AZ", Ru: "RU", Eng: "EN", Arab: "AR" };
const TEXT_FIELDS = new Set(["title", "description", "duration", "requirements", "imageAlt"]);

const LF = (value) => String(value ?? "").replace(/\r\n?/g, "\n");
/** { az, ru, en, ar } of a field: null → "", and the server's CRLF → LF (what a textarea holds). */
const pick = (record, field) => Object.fromEntries(CMS_LOCALES.map((lng) => [lng, LF(record?.[`${field}${SUFFIX[lng]}`])]));
const bySortOrder = (a, b) => (a.sortOrder ?? 1e9) - (b.sortOrder ?? 1e9);
const localProcess = (key) => PROCESSES.find((p) => p.key === key);

const toStep = (s) => ({
    id: s.id,
    active: s.isActive !== false,
    titles: pick(s, "title"),
    explanations: pick(s, "description"),
    durations: pick(s, "duration"),
    requirements: pick(s, "requirements"),
    image: s.image ?? "",
    imageAlts: pick(s, "imageAlt"),
    photo: null, // a newly chosen File: sent as `image`
    removePhoto: false, // sent as deleteImage=true
});

export const newStep = () => ({ ...toStep({ id: `new-${Date.now()}` }), isNew: true });

/** A process of the API in the CMS's shape (list row and editor). */
export const toProcess = (raw) => {
    const slug = raw.slug ?? localProcess(raw.key)?.slug ?? "";
    const photo = raw.cardImage || raw.heroImage;
    return {
        id: raw.id,
        key: raw.key,
        slug,
        path: `/services/${slug}`,
        titles: pick(raw, "title"),
        country: raw.countryName || (localProcess(raw.key) ? countryName(raw.key) : ""),
        // Until a photo is uploaded the site shows the local one (config/processes.js).
        image: photo ? `${PROCESS_IMAGES}${photo}` : localProcess(raw.key)?.stepImage ?? "",
        status: raw.status,
        sortOrder: raw.sortOrder ?? null,
        stepCount: raw.stepCount ?? 0,
        steps: [...(raw.steps ?? [])].sort(bySortOrder).map(toStep),
    };
};

export const processRows = (list) => (Array.isArray(list) ? list : [])
    .map(toProcess)
    .sort((a, b) => bySortOrder(a, b) || a.titles.az.localeCompare(b.titles.az, "az"));

/** The list page: every process (admin: drafts too), in the API's sortOrder (read-only). */
export const useProcessList = () => {
    const query = useGetAllProcessesQuery(undefined, { refetchOnMountOrArgChange: true });
    const rows = useMemo(() => (query.data ? processRows(query.data.data) : null), [query.data]);
    return { ...query, rows };
};

// ── Draft store: one entry per process key { saved, draft, change } ─────────────

/** Comparable form: sorted keys, a File by name/size/date. */
const canon = (v) => {
    if (v instanceof File) return `file:${v.name}:${v.size}:${v.lastModified}`;
    if (Array.isArray(v)) return v.map(canon);
    if (v && typeof v === "object") {
        return Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => [k, canon(v[k])]));
    }
    return v;
};
const signature = (v) => JSON.stringify(canon(v));
/** Deep copy that keeps a chosen File as it is (its preview URL follows the object). */
const copy = (v) => {
    if (v instanceof File || v === null || typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map(copy);
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]));
};

let state = {};
const listeners = new Set();
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const put = (key, entry) => { state = { ...state, [key]: entry }; listeners.forEach((l) => l()); };
const dirtyOf = (entry) => Boolean(entry?.saved) && signature(entry.saved) !== signature(entry.draft);

export const processes = {
    /** The server's process becomes the saved version and the draft, unless the draft has unsaved edits. */
    load(key, raw) {
        const entry = state[key];
        if (dirtyOf(entry)) return;
        const saved = toProcess(raw);
        if (entry && signature(entry.saved) === signature(saved)) return;
        put(key, { saved, draft: copy(saved), change: "" });
    },
    /** `fn` changes a copy of the draft process. */
    update(key, fn, change) {
        const entry = state[key];
        const draft = copy(entry.draft);
        fn(draft);
        put(key, { ...entry, draft, change });
    },
    reset(key) {
        const entry = state[key];
        put(key, { ...entry, draft: copy(entry.saved), change: "" });
    },
    /** A request of the save went through: `fn(saved, draft)` brings both in line with its answer. */
    patch(key, fn) {
        const entry = state[key];
        const saved = copy(entry.saved);
        const draft = copy(entry.draft);
        fn(saved, draft);
        put(key, { ...entry, saved, draft, change: dirtyOf({ saved, draft }) ? entry.change : "" });
    },
};

/**
 * The editor's process: get-process-by-id/{key} fills the store. `paused` (while saving)
 * unsubscribes, so the step requests' cache invalidation cannot pour half-saved data in;
 * on resuming the process is fetched again (doc step 4: reload).
 */
export const useProcess = (key, { paused = false } = {}) => {
    const query = useGetProcessByIdQuery(key, { skip: paused || !key, refetchOnMountOrArgChange: true });
    const raw = query.data?.data;
    useEffect(() => { if (raw && !paused) processes.load(key, raw); }, [key, raw, paused]);
    const entry = useSyncExternalStore(subscribe, () => state[key]);
    return {
        process: entry?.draft ?? null,
        change: entry?.change ?? "",
        dirty: dirtyOf(entry),
        ready: Boolean(entry),
        notFound: !entry && query.error?.status === 404,
        failed: !entry && query.isError && query.error?.status !== 404,
        retrying: query.isFetching,
        refetch: query.refetch,
    };
};

/** Step row note (Figma 236:42700: "Müddət və tələblər təsdiq gözləyir" while both are empty). */
export const stepMeta = (step) => {
    if (step.isNew) return "Yeni · yadda saxlanmayıb";
    const has = (field) => Boolean(step[field].az.trim());
    const filled = [has("explanations") && "izah", has("durations") && "müddət", has("requirements") && "tələblər"].filter(Boolean);
    const waiting = [!has("durations") && "müddət", !has("requirements") && "tələblər"].filter(Boolean);
    if (waiting.length === 2) return has("explanations") ? "İzah var · müddət və tələblər təsdiq gözləyir" : "Müddət və tələblər təsdiq gözləyir";
    const text = `${filled.join(", ")} var${waiting.length ? ` · ${waiting[0]} təsdiq gözləyir` : ""}`;
    return text.charAt(0).toLocaleUpperCase("az") + text.slice(1);
};

/** What stops a step from being saved: { message, lng } or null. */
export const stepProblem = (step) => {
    if (!step.titles.az.trim()) return { message: "Addım başlığını daxil edin", lng: "az" };
    for (const [field, max] of Object.entries(LIMITS)) {
        for (const lng of CMS_LOCALES) {
            if (step[field][lng].trim().length > max) return { message: `${NAMES[FIELDS[field]]} (${LANG[lng]}) ən çox ${max} simvol ola bilər`, lng };
        }
    }
    return null;
};

/** create-process-step: the filled languages, the switch, and a new photo with its alt text. */
export const createForm = (step, processId) => {
    const fd = new FormData();
    fd.append("processId", processId);
    for (const [field, api] of Object.entries(FIELDS)) CMS_LOCALES.forEach((lng) => appendText(fd, `${api}${SUFFIX[lng]}`, step[field][lng]));
    fd.append("isActive", String(step.active));
    if (step.photo) {
        fd.append("image", step.photo);
        // The design has no alt field: the step title is the photo's alt text (doc's advice).
        CMS_LOCALES.forEach((lng) => appendText(fd, `imageAlt${SUFFIX[lng]}`, step.titles[lng]));
    }
    return fd;
};

/** update-process-step: only what changed ("" clears a language); null when nothing did. */
export const updateForm = (step, before) => {
    const fd = new FormData();
    fd.append("id", step.id);
    for (const [field, api] of Object.entries(FIELDS)) {
        CMS_LOCALES.forEach((lng) => appendChanged(fd, `${api}${SUFFIX[lng]}`, step[field][lng], before[field][lng]));
    }
    if (step.active !== before.active) fd.append("isActive", String(step.active));
    if (step.photo) {
        fd.append("image", step.photo);
        // Alt text = the title; "" clears an old photo's alt in a language without a title.
        CMS_LOCALES.forEach((lng) => fd.append(`imageAlt${SUFFIX[lng]}`, step.titles[lng].trim()));
    } else if (step.removePhoto && before.image) {
        fd.append("deleteImage", "true");
    } else if (before.image) {
        // A saved photo's alt follows the title (and gets one if it never had it).
        CMS_LOCALES.forEach((lng) => {
            const title = step.titles[lng].trim();
            if (title !== before.titles[lng].trim() || (lng === "az" && !before.imageAlts.az.trim())) fd.append(`imageAlt${SUFFIX[lng]}`, title);
        });
    }
    return [...fd.keys()].length > 1 ? fd : null;
};

/** reorder-process-steps: every step of the process, real ids, 1…n. */
export const reorderBody = (processId, steps) => ({ processId, items: steps.map((s, i) => ({ id: s.id, sortOrder: i + 1 })) });

const fieldLabel = (field) => {
    const [, base, suffix = ""] = String(field).match(/^(.*?)(Ru|Eng|Arab)?$/) ?? [];
    if (!NAMES[base]) return field;
    return TEXT_FIELDS.has(base) ? `${NAMES[base]} (${LANG_OF_SUFFIX[suffix]})` : NAMES[base];
};

/** "Addım 03 · Müraciət: Başlıq (RU): …" for a step request the server refused. */
export const stepErrorText = (error, position, title) => {
    const { message, fieldErrors } = parseApiError(error);
    const fields = Object.entries(fieldErrors).map(([field, text]) => `${fieldLabel(field)}: ${text}`);
    return `Addım ${pad2(position)}${title ? ` · ${title}` : ""}: ${fields.length ? fields.join(" ") : message}`;
};

/**
 * The doc's save sequence for one process ("Prosesi saxlamaq"). Every answer is applied at
 * once (a new step takes its real id), so a failure halfway leaves only the rest unsaved and
 * the next "Yadda saxla" never creates a step twice. Throws an Error with `stepId` (or null).
 */
export async function saveProcess(key, { createStep, updateStep, reorderSteps }) {
    const processId = state[key].saved.id;
    const position = (id) => state[key].draft.steps.findIndex((s) => s.id === id) + 1;
    const fail = (error, step) => Object.assign(new Error(stepErrorText(error, position(step.id), step.titles.az.trim())), { stepId: step.id });

    // The answer replaces the draft's step only if nobody edited it meanwhile.
    const apply = (sent, fresh, append = false) => {
        const sentSignature = signature(sent);
        processes.patch(key, (saved, draft) => {
            if (append) saved.steps.push(copy(fresh));
            else saved.steps = saved.steps.map((s) => (s.id === sent.id ? copy(fresh) : s));
            const i = draft.steps.findIndex((s) => s.id === sent.id);
            if (i < 0) return;
            if (signature(draft.steps[i]) === sentSignature) { draft.steps[i] = copy(fresh); return; }
            const rest = { ...draft.steps[i] };
            delete rest.isNew;
            const samePhoto = rest.photo === sent.photo && rest.removePhoto === sent.removePhoto;
            draft.steps[i] = { ...rest, id: fresh.id, ...(samePhoto ? { image: fresh.image, imageAlts: fresh.imageAlts, photo: null, removePhoto: false } : {}) };
        });
    };

    // 1. New steps, in list order: the server adds each one at the end.
    for (const step of state[key].draft.steps.filter((s) => s.isNew)) {
        let answer;
        try { answer = await createStep(createForm(step, processId)).unwrap(); } catch (error) { throw fail(error, step); }
        if (!answer?.data?.id) throw Object.assign(new Error(`Addım ${pad2(position(step.id))}: server yeni addımın id-sini qaytarmadı.`), { stepId: step.id });
        apply(step, toStep(answer.data), true);
    }

    // 2. Saved steps that changed.
    for (const step of state[key].draft.steps) {
        const before = state[key].saved.steps.find((s) => s.id === step.id);
        if (step.isNew || !before || signature(step) === signature(before)) continue;
        const fd = updateForm(step, before);
        if (!fd) { apply(step, before); continue; } // only spaces changed
        let answer;
        try { answer = await updateStep(fd).unwrap(); } catch (error) { throw fail(error, step); }
        apply(step, answer?.data ? toStep(answer.data) : { ...copy(step), photo: null, removePhoto: false });
    }

    // 3. The order, with every saved step, when it differs from the server's.
    const order = state[key].draft.steps.filter((s) => !s.isNew).map((s) => s.id);
    if (order.join() !== state[key].saved.steps.map((s) => s.id).join()) {
        try {
            await reorderSteps(reorderBody(processId, order.map((id) => ({ id })))).unwrap();
        } catch (error) {
            throw Object.assign(new Error(`Sıranı yadda saxlamaq alınmadı: ${parseApiError(error).message}`), { stepId: null });
        }
        processes.patch(key, (saved) => { saved.steps = order.map((id) => saved.steps.find((s) => s.id === id)).filter(Boolean); });
    }
}
