import { useMemo } from "react";
import { useGetAllContactQuery } from "../../../api/userApi.js";

/**
 * Inquiries as the V2 CMS shows them (Figma "03 · Müraciətlər").
 *
 * `/Contact/get-all-contacts` returns today only name, surname, email, phoneNumber,
 * description and the tour/service/clinic name. Everything else is read from the
 * fields the backend is expected to add (several likely names are accepted), and
 * V2 site forms already write "İstiqamət: …", "İxtisas: …" lines at the top of
 * `description` (features/inquiry/submitInquiry.js), which are parsed here.
 */

/** Flip once the backend has the status endpoint (see updateContactStatus in api/userApi.js). */
export const STATUS_API_READY = false;

export const STATUSES = [
    { value: "new", label: "Yeni" },
    { value: "contacted", label: "Əlaqə saxlanıldı" },
    { value: "offer", label: "Təklif göndərildi" },
    { value: "patient", label: "Pasiyent" },
];
export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label ?? value;

const STATUS_ALIASES = {
    0: "new", 1: "contacted", 2: "offer", 3: "patient",
    new: "new", yeni: "new",
    contacted: "contacted", "əlaqəsaxlanıldı": "contacted",
    offer: "offer", offersent: "offer", proposal: "offer", "təklifgöndərildi": "offer",
    patient: "patient", pasiyent: "patient",
};
/** "Offer_Sent", "offer sent", 2 … → "offer"; unknown → null. */
const toStatus = (raw) => STATUS_ALIASES[String(raw ?? "").toLowerCase().replace(/[\s_-]+/g, "")] ?? null;

export const LANGUAGES = { az: "Azərbaycanca", en: "İngiliscə", ru: "Rusca", ar: "Ərəbcə" };

export const DATE_RANGES = [
    { value: "all", label: "Hamısı" },
    { value: "7", label: "Son 7 gün" },
    { value: "30", label: "Son 30 gün" },
    { value: "90", label: "Son 90 gün" },
];

const pick = (obj, keys) => {
    for (const key of keys) {
        const value = obj?.[key];
        if (value !== undefined && value !== null && value !== "") return value;
    }
    return undefined;
};

// Labels written by toContactPayload; only these are taken out of the message.
const DESCRIPTION_LABELS = {
    "İstiqamət": "country",
    "İxtisas": "specialty",
    "Klinika": "clinic",
    "Sanatoriya": "sanatorium",
    "Xidmət": "service",
    "Addım": "step",
    "Yaşadığı ölkə": "residence",
    "Əlaqə üsulu": "contactMethod",
};

/** Splits a V2 form description into its labelled lines and the free-text message. */
export const parseDescription = (text = "") => {
    const fields = {};
    const lines = String(text).split(/\r?\n/);
    let i = 0;
    for (; i < lines.length; i++) {
        const match = lines[i].match(/^([^:]{2,20}):\s*(.+)$/);
        const key = match && DESCRIPTION_LABELS[match[1].trim()];
        if (!key) break;
        fields[key] = match[2].trim();
    }
    if (i > 0 && lines[i]?.trim() === "") i++;
    return { fields, message: lines.slice(i).join("\n").trim() };
};

const toDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const pad = (n) => String(n).padStart(2, "0");
/** 16.12.2026 · 14:20 */
export const formatDateTime = (date) =>
    date ? `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}` : "";

const toNumber = (raw) => {
    const given = pick(raw, ["number", "inquiryNumber", "code", "referenceNumber"]);
    if (given) return String(given);
    const id = String(raw.id ?? "");
    return /^\d+$/.test(id) ? `MR-${id}` : `MR-${id.slice(0, 6).toUpperCase()}`;
};

const toFiles = (raw) => {
    const list = pick(raw, ["files", "attachments", "documents"]);
    if (!Array.isArray(list)) return [];
    return list.map((file) => {
        if (typeof file === "string") return { name: decodeURIComponent(file.split("/").pop() || file), url: file };
        return {
            name: pick(file, ["name", "fileName", "originalName"]) ?? "fayl",
            url: pick(file, ["url", "fileUrl", "path", "downloadUrl"]),
            size: pick(file, ["size", "fileSize", "length"]),
        };
    });
};

const toHistory = (raw) => {
    const list = pick(raw, ["statusHistory", "history"]);
    if (!Array.isArray(list)) return [];
    return list.map((h) => ({
        status: toStatus(pick(h, ["status", "newStatus"])) ?? "new",
        date: toDate(pick(h, ["date", "createdDate", "createdAt", "changedAt"])),
        by: pick(h, ["by", "changedBy", "user", "author"]),
        note: pick(h, ["note", "comment"]),
    }));
};

const toNotifications = (raw) => {
    const list = pick(raw, ["notifications", "deliveries"]);
    if (!Array.isArray(list)) return [];
    return list.map((n) => ({
        channel: /whats|wa/i.test(pick(n, ["channel", "type"]) ?? "") ? "whatsapp" : "email",
        title: pick(n, ["title", "name"]) ?? "Bildiriş",
        state: String(pick(n, ["status", "state"]) ?? "").toLowerCase(),
        date: toDate(pick(n, ["date", "sentAt", "createdDate"])),
        note: pick(n, ["note", "error", "description"]),
    }));
};

/** One API record → the shape the CMS screens use. Missing values stay empty. */
export const toInquiry = (raw, index = 0) => {
    const { fields, message } = parseDescription(raw.description);
    const language = String(pick(raw, ["language", "lang", "languageCode", "culture"]) ?? "").slice(0, 2).toLowerCase();
    return {
        id: String(raw.id ?? index),
        number: toNumber(raw),
        order: /^\d+$/.test(String(raw.id)) ? Number(raw.id) : index,
        date: toDate(pick(raw, ["createdDate", "createDate", "createdAt", "creationDate", "date", "createdOn"])),
        // null while the API has no status: shown as "—", never guessed.
        status: toStatus(pick(raw, ["status", "statusName", "inquiryStatus"])),
        country: pick(raw, ["country", "countryName", "destination"]) ?? fields.country ?? "",
        specialty: pick(raw, ["specialty", "specialtyName"]) ?? fields.specialty ?? "",
        source: pick(raw, ["sourcePage", "source", "pageUrl", "sourceUrl", "referrer"]) ?? "",
        language,
        channel: pick(raw, ["channel"]) ?? "Sayt forması",
        name: [raw.name, raw.surname].filter(Boolean).join(" "),
        phone: raw.phoneNumber ?? raw.phone ?? "",
        email: raw.email ?? "",
        contactMethod: pick(raw, ["contactMethod", "preferredContact"]) ?? fields.contactMethod ?? "",
        // Context the V1 forms send (tour/clinic/service pages) and V2 extras.
        topics: [
            ["Klinika", raw.clinicName ?? fields.clinic],
            ["Sanatoriya", raw.sanatoriumName ?? fields.sanatorium],
            ["Tur", raw.tourName],
            ["Xidmət", raw.serviceName ?? fields.service],
            ["Addım", fields.step],
            ["Yaşadığı ölkə", fields.residence],
        ].filter(([, value]) => value),
        message,
        files: toFiles(raw),
        history: toHistory(raw),
        notifications: toNotifications(raw),
    };
};

/** All inquiries, normalised, newest first. */
export const useInquiries = () => {
    const query = useGetAllContactQuery();
    const inquiries = useMemo(() => {
        const list = Array.isArray(query.data?.data) ? query.data.data : [];
        return list.map(toInquiry).sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0) || b.order - a.order);
    }, [query.data]);
    return { ...query, inquiries };
};

/** Count of "Yeni" inquiries for the menu badge; null until the API returns statuses. */
export const useNewInquiryCount = () => {
    const { inquiries } = useInquiries();
    if (!inquiries.some((i) => i.status)) return null;
    return inquiries.filter((i) => i.status === "new").length;
};
