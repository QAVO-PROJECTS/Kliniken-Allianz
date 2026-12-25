import { TEAM_IMAGES } from "../../config/mediaUrls.js";

/**
 * "Komandamız" (team members) on /TeamMember/* (Kliniken-API.md Bölmə 6 "Komandamız"; the
 * designer left this CMS section out, the frontend proposed the endpoints in Kliniken-Team-API.md).
 *
 * Live since 2026-12-25 (backend deploy; GET get-all-team-members 200, get-team-member-by-id 401
 * without a token), so TEAM_API_READY is true and the hooks call the API. `teamPreview` below is the
 * browser copy (localStorage) that stood in before: false sends the hooks back to it, e.g. for a
 * local demo without the backend. Members saved there were never sent to the server.
 */
export const TEAM_API_READY = true;

export const TEAM_URL = {
    list: "/TeamMember/get-all-team-members",
    one: (id) => `/TeamMember/get-team-member-by-id/${id}`,
    create: "/TeamMember/create-team-member",
    update: "/TeamMember/update-team-member",
    remove: (id) => `/TeamMember/delete-team-member/${id}`,
    reorder: "/TeamMember/reorder-team-members",
};

/** A saved photo: a file name in files/team_images (API), or a data: URL (browser copy). */
export const teamPhotoUrl = (photo) => {
    if (!photo) return "";
    return /^(data:|https?:\/\/)/i.test(photo) ? photo : TEAM_IMAGES + photo;
};

// --- browser copy (only when TEAM_API_READY = false) -----------------------------------------

const KEY = "ka-team-preview";
const LOCALES = ["", "Eng", "Ru", "Arab"];
const POSITION_FIELDS = LOCALES.map((s) => `position${s}`);
const NAME_MAX = 100;
const POSITION_MAX = 150;

const read = () => {
    try {
        const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
};
const write = (list) => localStorage.setItem(KEY, JSON.stringify(list));
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
const renumber = (list) => [...list].sort(bySortOrder).map((m, i) => ({ ...m, sortOrder: i + 1 }));
const ok = (data, statusCode = 200) => ({ data: { statusCode, data } });
const fail = (status, error, errors) => ({ error: { status, data: { statusCode: status, error, ...(errors ? { errors } : {}) } } });
const invalid = (errors) => fail(400, errors.map((e) => e.message).join(" "), errors);
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

/** The server turns photos into .webp; the browser copy keeps a small 4:5 webp so localStorage does not fill up. */
const shrink = async (file) => {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 640 / bitmap.width, 800 / bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    return canvas.toDataURL("image/webp", 0.82);
};

/** The proposal's checks: name always; a published member needs the AZ position and a photo. */
const check = (m) => {
    const errors = [];
    if (!String(m.fullName ?? "").trim()) errors.push({ field: "fullName", message: "Ad və soyad boş ola bilməz!" });
    else if (m.fullName.length > NAME_MAX) errors.push({ field: "fullName", message: `Ad və soyad ən çox ${NAME_MAX} simvol ola bilər!` });
    POSITION_FIELDS.forEach((f) => {
        if ((m[f] ?? "").length > POSITION_MAX) errors.push({ field: f, message: `Vəzifə ən çox ${POSITION_MAX} simvol ola bilər!` });
    });
    if (m.status === "Published") {
        if (!String(m.position ?? "").trim()) errors.push({ field: "position", message: "Dərc etmək üçün vəzifə (AZ) yazılmalıdır!" });
        if (!m.photo) errors.push({ field: "photo", message: "Dərc etmək üçün şəkil əlavə olunmalıdır!" });
    }
    if (m.status && !["Draft", "Published"].includes(m.status)) errors.push({ field: "status", message: "Status yanlışdır!" });
    return errors;
};

/** Reads a form-data body the way the proposal does: a missing field stays, "" clears. */
const applyForm = async (member, fd) => {
    const next = { ...member };
    for (const field of ["fullName", ...POSITION_FIELDS, "status"]) {
        if (fd.has(field)) next[field] = String(fd.get(field)).trim() || (field === "status" ? next.status : null);
    }
    const photo = fd.get("photo");
    if (photo instanceof Blob && photo.size) next.photo = await shrink(photo);
    if (fd.has("sortOrder") && Number(fd.get("sortOrder")) >= 1) next.sortOrder = Number(fd.get("sortOrder"));
    return next;
};

/** Moves `id` to `place` (1…n) and renumbers the rest, as sortOrder does on the server. */
const place = (list, id, at) => {
    const rest = list.filter((m) => m.id !== id).sort(bySortOrder);
    const item = list.find((m) => m.id === id);
    rest.splice(Math.min(Math.max(at, 1), rest.length + 1) - 1, 0, item);
    return rest.map((m, i) => ({ ...m, sortOrder: i + 1 }));
};

const saveAll = (list) => {
    try {
        write(list);
        return null;
    } catch {
        return fail(413, "Brauzerin yaddaşı doldu: daha kiçik şəkil seçin və ya bir neçə üzvü silin.");
    }
};

export const teamPreview = {
    /** `admin`: the CMS sees drafts; a visitor sees only published members. */
    list(params, { admin }) {
        let list = renumber(read());
        if (!admin) list = list.filter((m) => m.status === "Published");
        else if (params?.status) list = list.filter((m) => m.status === params.status);
        return ok(list);
    },
    one(id) {
        const found = read().find((m) => m.id === id);
        return found ? ok(found) : fail(404, "Komanda üzvü tapılmadı!");
    },
    async create(fd) {
        const now = new Date().toISOString();
        const list = renumber(read());
        let member = { id: uuid(), fullName: "", position: null, positionEng: null, positionRu: null, positionArab: null, photo: null, status: "Draft", sortOrder: list.length + 1, createdAt: now, updatedAt: now };
        member = await applyForm(member, fd);
        const errors = check(member);
        if (errors.length) return invalid(errors);
        const next = place([...list, member], member.id, member.sortOrder);
        return saveAll(next) ?? ok(next.find((m) => m.id === member.id), 201);
    },
    async update(fd) {
        const list = renumber(read());
        const id = fd.get("id");
        const was = list.find((m) => m.id === id);
        if (!was) return fail(404, "Komanda üzvü tapılmadı!");
        const member = { ...(await applyForm(was, fd)), updatedAt: new Date().toISOString() };
        const errors = check(member);
        if (errors.length) return invalid(errors);
        const next = place(list.map((m) => (m.id === id ? member : m)), id, member.sortOrder);
        return saveAll(next) ?? ok(next.find((m) => m.id === id));
    },
    remove(id) {
        const list = read();
        if (!list.some((m) => m.id === id)) return fail(404, "Komanda üzvü tapılmadı!");
        return saveAll(renumber(list.filter((m) => m.id !== id))) ?? { data: { statusCode: 200, message: "Komanda üzvü silindi" } };
    },
    reorder(body) {
        const list = read();
        const items = Array.isArray(body?.items) ? body.items : [];
        if (!items.length) return invalid([{ field: "items", message: "Sıra siyahısı boşdur!" }]);
        const ids = new Set(items.map((i) => i.id));
        if (ids.size !== items.length || list.some((m) => !ids.has(m.id)) || items.some((i) => !list.some((m) => m.id === i.id))) {
            return invalid([{ field: "items", message: "Siyahıdakı bütün elementlər göndərilməlidir!" }]);
        }
        if (new Set(items.map((i) => i.sortOrder)).size !== items.length) return invalid([{ field: "items", message: "Sıra nömrələri təkrarlana bilməz!" }]);
        const order = new Map(items.map((i) => [i.id, i.sortOrder]));
        return saveAll(renumber(list.map((m) => ({ ...m, sortOrder: order.get(m.id) })))) ?? { data: { statusCode: 200, message: "Sıra uğurla yeniləndi" } };
    },
};
