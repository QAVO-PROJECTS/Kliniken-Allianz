import i18n from "../../../i18n/index.js";
import { VIEW_CARD_IMAGES, VIEW_POSTERS } from "../../../config/mediaUrls.js";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { STATUS } from "../../../components/admin/cms/Publish.jsx";
import { SUFFIX, appendChanged, appendText, emptyTexts, texts } from "../../../components/admin/cms/apiForm.js";
import { youtubeId } from "../../../components/admin/cms/media.js";
import { vimeoPlayer } from "../../../components/patterns/detailData.js";

/**
 * Reviews on /CustomerView/* (doc Bölmə 5, tasks 9–10), shown the V2 way (Figma "11 · Rəylər").
 * A review is a text review (reviewText*, an optional photo) or a video review (an uploaded
 * video and its transcript*). Both name a treatment country (countryId) and a direction: a
 * specialty of that country or a tour (specialtyId / tourId, never both). Publishing needs
 * the written consent and the source check. German (Alm) fields are never sent.
 */
export { SUFFIX, emptyTexts };

export const TYPE = Object.freeze({ TEXT: "Text", VIDEO: "Video" });
export const TYPE_LABEL = { [TYPE.TEXT]: "Mətn rəy", [TYPE.VIDEO]: "Video rəy" };
/** API: "ReviewText ən çox 500 simvol ola bilər!" (AZ only; translations have no limit). */
export const TEXT_MAX = 500;
/** API: customerName string(100), title string(200). */
export const NAME_MAX = 100;
export const TITLE_MAX = 200;
/**
 * Backend 2026-12-25: a review video is at most 50 MB (it was 300); the CMS checks the size before
 * the upload and says so in the backend's words. MP4 only, as that text says (the API also took
 * mov, avi, mkv, flv, wmv, converted slowly to .webm). A bigger video goes in as a link (videoUrl).
 */
export const VIDEO_EXTENSIONS = ["mp4"];
export const VIDEO_MAX_MB = 50;
export const VIDEO_HINT = "MP4, ən çox 50 MB. Daha böyük video üçün YouTube/Vimeo linki əlavə edin.";
/** API: videoUrl string(500), "https:// ilə başlayan tam ünvan". */
export const VIDEO_LINK_MAX = 500;
/** Tours are Azerbaijan's wellness trips (Figma 241:48187: "Azərbaycan · Naftalan turu"). */
export const TOUR_COUNTRY = "azerbaijan";

/** A country's specialties in the API's order: the main group, then "Other", each by its own sortOrder. */
export const orderedSpecialties = (country) => [...(country?.specialties ?? [])]
    .sort((a, b) => (a.group === "Other") - (b.group === "Other") || (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

/** The direction select's value: "s:<specialty id>", "t:<tour id>" or "". */
export const directionOf = (review) =>
    review?.tourId ? `t:${review.tourId}` : review?.specialtyId ? `s:${review.specialtyId}` : "";
export const splitDirection = (value) => {
    const [kind, ...rest] = String(value ?? "").split(":");
    const id = rest.join(":");
    return { specialtyId: kind === "s" ? id : "", tourId: kind === "t" ? id : "" };
};

/** A saved video: a file in files/view_videos, or a full https:// link. */
export const isLink = (url) => /^https?:\/\//i.test(String(url ?? ""));

/**
 * The link field: an https link the site can play, a YouTube or a Vimeo video. The API checks
 * https:// only; another link would show an empty player on the site.
 */
export const videoLinkError = (link) => {
    const v = String(link ?? "").trim();
    if (!v) return "";
    if (!/^https:\/\//i.test(v)) return "Video linki https:// ilə başlayan tam ünvan olmalıdır";
    if (!youtubeId(v) && !vimeoPlayer(v)) return "Yalnız YouTube və ya Vimeo video linki: sayt başqa linki oynada bilmir";
    return "";
};
export const playableLink = (link) => (link.trim() && !videoLinkError(link) ? link.trim() : "");

/** The form's starting values. Legacy reviews come with consent and source check false. */
export const initialValues = (review) => ({
    type: review?.type === TYPE.VIDEO ? TYPE.VIDEO : TYPE.TEXT,
    status: review?.status ?? STATUS.DRAFT,
    country: review?.treatmentCountry ?? "",
    direction: directionOf(review),
    name: review?.customerName ?? "",
    texts: review ? texts(review, "reviewText") : emptyTexts(),
    titles: review ? texts(review, "title") : emptyTexts(),
    transcripts: review ? texts(review, "transcript") : emptyTexts(),
    rating: review?.rating ? String(review.rating) : "",
    consent: review?.hasWrittenConsent === true,
    source: review?.isSourceVerified === true,
    photo: null,
    poster: null,
    video: null,
    // A review saved with a link shows it here; one saved with a file starts empty.
    link: isLink(review?.videoUrl) ? review.videoUrl : "",
});

/**
 * `mode` "publish" (status Published) checks what the API needs to publish; a draft or a
 * deactivated review needs the name only. `hasVideo`: the review already has a saved video
 * FILE (a saved link is in `values.link`, and clearing it leaves no video).
 */
export const validateReview = (values, { mode = "publish", hasVideo = false } = {}) => {
    const errors = {};
    if (!values.name.trim()) errors.name = "Göstərilən adı daxil edin";
    if (values.type === TYPE.TEXT && values.texts.az.trim().length > TEXT_MAX) errors.text = `Rəy mətni ən çox ${TEXT_MAX} simvol ola bilər`;
    if (values.type === TYPE.VIDEO && !values.video && videoLinkError(values.link)) errors.link = videoLinkError(values.link);
    if (mode !== "publish") return errors;
    if (!values.country) errors.country = "Müalicə ölkəsini seçin";
    if (!values.direction) errors.direction = "İxtisas və ya tur seçin";
    if (values.type === TYPE.TEXT) {
        if (!values.texts.az.trim()) errors.text = "Rəy mətnini daxil edin";
    } else {
        if (!values.video && !values.link.trim() && !hasVideo) errors.video = "Video faylını və ya linkini əlavə edin";
        if (!values.transcripts.az.trim()) errors.transcript = "Videonun transkriptini yazın";
    }
    if (!values.consent) errors.consent = "Pasiyentin yazılı razılığını təsdiqləyin";
    if (!values.source) errors.source = "Mənbənin yoxlanıldığını təsdiqləyin";
    return errors;
};

/** The API's field names (errors[].field) → the form's error keys. */
export const SERVER_FIELDS = {
    customerName: "name",
    type: "type",
    countryId: "country",
    specialtyId: "direction",
    tourId: "direction",
    rating: "rating",
    hasWrittenConsent: "consent",
    isSourceVerified: "source",
    profilImage: "photo",
    posterImage: "poster",
    video: "video",
    videoUrl: "link",
    ...Object.fromEntries(CMS_LOCALES.flatMap((lng) => [
        [`reviewText${SUFFIX[lng]}`, "text"],
        [`title${SUFFIX[lng]}`, "title"],
        [`transcript${SUFFIX[lng]}`, "transcript"],
    ])),
};

/** The type's own texts: a text review's reviewText*, a video review's title* and transcript*. */
const appendTypeTexts = (fd, values, before) => {
    const fields = values.type === TYPE.TEXT
        ? [["reviewText", values.texts, before?.texts]]
        : [["title", values.titles, before?.titles], ["transcript", values.transcripts, before?.transcripts]];
    fields.forEach(([field, now, was]) => CMS_LOCALES.forEach((lng) => {
        const key = `${field}${SUFFIX[lng]}`;
        if (was) appendChanged(fd, key, now[lng], was[lng]);
        else appendText(fd, key, now[lng]);
    }));
};
/**
 * A new file goes as `video`; otherwise a new or changed link as `videoUrl` ("" removes a saved
 * link). `before`: the saved values (update) or null (create).
 */
const appendTypeFiles = (fd, values, before) => {
    if (values.type === TYPE.TEXT) {
        if (values.photo) fd.append("profilImage", values.photo);
    } else {
        const link = values.link.trim();
        if (values.video) fd.append("video", values.video);
        else if (before ? link !== before.link : link) fd.append("videoUrl", link);
        if (values.poster) fd.append("posterImage", values.poster);
    }
};

/** create-customer-view. `status` is always sent (without it the API publishes). */
export const createForm = (values, status) => {
    const fd = new FormData();
    fd.append("type", values.type);
    fd.append("customerName", values.name.trim());
    fd.append("status", status);
    if (values.country) fd.append("countryId", values.country);
    const { specialtyId, tourId } = splitDirection(values.direction);
    if (specialtyId) fd.append("specialtyId", specialtyId);
    if (tourId) fd.append("tourId", tourId);
    fd.append("rating", values.rating);
    fd.append("hasWrittenConsent", String(values.consent));
    fd.append("isSourceVerified", String(values.source));
    appendTypeTexts(fd, values, null);
    appendTypeFiles(fd, values, null);
    return fd;
};

/**
 * update-customer-view: the id, the status (always: without it the publish rules are not
 * checked) and what changed. A new country or direction sends both, with the other
 * direction emptied: the API looks the specialty up in the new country and refuses a
 * specialty and a tour together.
 */
export const updateForm = (values, review, status) => {
    const before = initialValues(review);
    const fd = new FormData();
    fd.append("id", review.id);
    fd.append("status", status);
    if (values.type !== before.type) fd.append("type", values.type);
    appendChanged(fd, "customerName", values.name, before.name);
    if (values.country !== before.country || values.direction !== before.direction) {
        if (values.country) fd.append("countryId", values.country);
        const { specialtyId, tourId } = splitDirection(values.direction);
        fd.append("specialtyId", specialtyId);
        fd.append("tourId", tourId);
    }
    if (values.rating !== before.rating) fd.append("rating", values.rating);
    if (values.consent !== before.consent) fd.append("hasWrittenConsent", String(values.consent));
    if (values.source !== before.source) fd.append("isSourceVerified", String(values.source));
    appendTypeTexts(fd, values, before);
    appendTypeFiles(fd, values, before);
    return fd;
};

/** One list row (Figma 241:48187). */
export const toRow = (raw) => {
    const video = raw.type === TYPE.VIDEO;
    const country = raw.countryName || (raw.treatmentCountry ? i18n.t(`nav.${raw.treatmentCountry}`, { defaultValue: raw.treatmentCountry }) : "");
    return {
        id: raw.id,
        name: raw.customerName || "—",
        type: video ? TYPE.VIDEO : TYPE.TEXT,
        // Translations of the review's own text: a video review's transcript.
        texts: texts(raw, video ? "transcript" : "reviewText"),
        image: video
            ? (raw.posterImage ? VIEW_POSTERS + raw.posterImage : "")
            : (raw.profilImage ? VIEW_CARD_IMAGES + raw.profilImage : ""),
        country,
        direction: raw.directionName || "",
        // Only a verified rating (a rating and a checked source): older reviews carry an unchecked 5.
        rating: raw.rating && (raw.isRatingVerified ?? raw.isSourceVerified === true) ? raw.rating : null,
        status: raw.status ?? STATUS.PUBLISHED,
        sortOrder: raw.sortOrder ?? 0,
    };
};
