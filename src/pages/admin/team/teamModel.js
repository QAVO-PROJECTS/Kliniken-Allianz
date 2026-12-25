import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import { SUFFIX, appendChanged, appendText, emptyTexts, texts } from "../../../components/admin/cms/apiForm.js";
import { teamPhotoUrl } from "../../../features/team/teamApi.js";

/**
 * "Komandamız" on /TeamMember/* (Kliniken-API.md Bölmə 6). Built from the
 * site's team card (About, Figma 155:20116: a 4:5 photo, the name, the position) and the CMS
 * patterns of the other sections: the sortable list of "Əlavə xidmətlər" (237:44277) and the
 * editor of "Rəylər" (241:49014). A member has one name (not translated, like the site shows
 * it), a position in AZ / RU / EN / AR and one photo. The site shows a published member that
 * has a name and a photo. German (Alm) is not sent.
 */
export { emptyTexts };
export const NAME_MAX = 100;
export const POSITION_MAX = 150;
/** The site's card frame (about.scss: `.ab-v2__member .ds-media`, ratio 4 / 5). */
export const PHOTO_RATIO = "4 / 5";

const LAST = Number.MAX_SAFE_INTEGER;
export const bySortOrder = (a, b) => (a.sortOrder ?? LAST) - (b.sortOrder ?? LAST);

export const initialValues = (member) => ({
    name: member?.fullName ?? "",
    positions: member ? texts(member, "position") : emptyTexts(),
    status: member?.status ?? STATUS.DRAFT,
    order: member?.sortOrder ? String(member.sortOrder) : "",
    photo: null,
});

/** `published`: the member is published after this save. `hasPhoto`: a saved photo exists. */
export const validateMember = (values, { published, hasPhoto }) => {
    const errors = {};
    if (!values.name.trim()) errors.name = "Ad və soyadı daxil edin";
    if (values.order && Number(values.order) < 1) errors.order = "Sıra 1-dən kiçik ola bilməz";
    if (!published) return errors;
    if (!values.positions.az.trim()) errors.position = "Vəzifəni (AZ) yazın";
    if (!values.photo && !hasPhoto) errors.photo = "Şəkil əlavə edin: saytda yalnız şəkli olan üzv göstərilir";
    return errors;
};

/** API field (errors[].field) → the form's error key. */
export const SERVER_FIELDS = {
    fullName: "name",
    photo: "photo",
    status: "status",
    sortOrder: "order",
    ...Object.fromEntries(CMS_LOCALES.map((lng) => [`position${SUFFIX[lng]}`, "position"])),
};

/** create-team-member. `status` is always sent. */
export const createForm = (values, status) => {
    const fd = new FormData();
    fd.append("fullName", values.name.trim());
    CMS_LOCALES.forEach((lng) => appendText(fd, `position${SUFFIX[lng]}`, values.positions[lng]));
    if (values.photo) fd.append("photo", values.photo);
    fd.append("status", status);
    if (values.order) fd.append("sortOrder", values.order);
    return fd;
};

/** update-team-member: the id, the status (always) and what changed ("" clears a position). */
export const updateForm = (values, member, status) => {
    const before = initialValues(member);
    const fd = new FormData();
    fd.append("id", member.id);
    fd.append("status", status);
    appendChanged(fd, "fullName", values.name, before.name);
    CMS_LOCALES.forEach((lng) => appendChanged(fd, `position${SUFFIX[lng]}`, values.positions[lng], before.positions[lng]));
    if (values.photo) fd.append("photo", values.photo);
    if (values.order && values.order !== before.order) fd.append("sortOrder", values.order);
    return fd;
};

/** One list row. `active`: the list switch (Published = on the site). */
export const toRow = (raw) => {
    const status = raw.status || STATUS.DRAFT;
    const positions = texts(raw, "position");
    return {
        id: raw.id,
        name: raw.fullName || "—",
        position: positions.az,
        positions,
        photo: teamPhotoUrl(raw.photo),
        status,
        active: status === STATUS.PUBLISHED,
        sortOrder: raw.sortOrder ?? null,
    };
};

export const memberRows = (data) => (Array.isArray(data?.data) ? data.data.map(toRow).sort(bySortOrder) : []);

/** What a published member still lacks for the site (name, photo): "" when it is shown. */
export const siteGap = (row) => {
    if (!row.active) return "Saytda görünmür";
    if (!row.photo) return "Şəkil yoxdur: saytda görünmür";
    return "";
};

/** The list switch: PUT with id + status. */
export const statusForm = (id, status) => {
    const fd = new FormData();
    fd.append("id", id);
    fd.append("status", status);
    return fd;
};

/** PUT /TeamMember/reorder-team-members: every member, drafts too, 1…n. */
export const reorderBody = (rows) => ({ items: rows.map((r, i) => ({ id: r.id, sortOrder: i + 1 })) });
