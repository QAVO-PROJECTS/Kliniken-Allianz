import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { VIEW_POSTERS, VIEW_VIDEOS } from '../../../config/mediaUrls.js';
import { vimeoPlayer, youtubeId } from '../../../components/patterns/detailData.js';
import { noDash } from '../Home/shared/text.js';

/**
 * How a review (/CustomerView) is shown on the site (doc Bölmə 5, tasks 11–12).
 * The card names the treatment country and the direction (countryName*, directionName*);
 * older reviews have neither, and keep showing the patient's own country (`country`).
 */
const clean = (value) => String(value ?? '').trim();

export const isVideoReview = (review) => review?.type === 'Video';

/** The treatment country and the direction in the current language, the filled ones only. */
export const reviewPills = (review) =>
    [getLocalizedText(review, 'countryName'), getLocalizedText(review, 'directionName')].map(clean).filter(Boolean);

/** One line for the home card: "Almaniya · Kardiologiya", or the patient's country of an older review. */
export const reviewMeta = (review) => reviewPills(review).join(' · ') || clean(getLocalizedText(review, 'country'));

export const reviewQuote = (review) => clean(noDash(getLocalizedText(review, 'reviewText')));

/**
 * A video review's player: a file in files/view_videos ({ src }), or a saved link —
 * a YouTube one plays embedded ({ youtube }), a Vimeo one in the Vimeo player ({ vimeo }: the
 * player URL), another one as a file ({ src }). null: no video.
 */
export function reviewVideo(review) {
    const url = clean(review?.videoUrl);
    if (!url) return null;
    if (!/^https?:\/\//i.test(url)) return { src: VIEW_VIDEOS + url };
    const youtube = youtubeId(url);
    if (youtube) return { youtube };
    const vimeo = vimeoPlayer(url);
    return vimeo ? { vimeo } : { src: url };
}

/** The card's poster: the uploaded one, else the YouTube still; "" lets a file show its first frame. */
export function reviewPoster(review) {
    if (review?.posterImage) return VIEW_POSTERS + review.posterImage;
    const youtube = reviewVideo(review)?.youtube;
    return youtube ? `https://i.ytimg.com/vi/${youtube}/hqdefault.jpg` : '';
}

/** Shown on the site: a text review with its text, a video review with its video. */
export const isShowable = (review) => (isVideoReview(review) ? Boolean(reviewVideo(review)) : Boolean(reviewQuote(review)));
