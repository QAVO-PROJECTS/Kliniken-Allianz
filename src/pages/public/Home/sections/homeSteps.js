import step1Img from '../../../../assets/v2/home/process-step-01.jpg';
import { getLocalizedText } from '../../../../i18n/getLocalizedText.js';
import { htmlParagraphs, pageImage } from '../../../../features/site/pageContent.js';

// Figma names the photos process-step-01…04.jpg; only 01 is delivered so far.
const FALLBACK = ['s1', 's2', 's3', 's4'];
const STEP_SECTIONS = ['journeyStep1', 'journeyStep2', 'journeyStep3', 'journeyStep4'];

/**
 * "Necə işləyirik" steps (also the hero's chips): the CMS page's sections journeyStep1…4
 * (visitors only get the visible ones), or the translations until the page arrives.
 * A step: { key, title, text: paragraphs, image, alt }.
 */
export const homeSteps = (page, lng, t) => {
    if (!page) {
        return FALLBACK.map((k) => ({ key: k, title: t(`homeV2.journey.${k}`), text: [t(`homeV2.journey.${k}d`)], image: step1Img, alt: '' }));
    }
    return (page.sections ?? [])
        .filter((s) => STEP_SECTIONS.includes(s.key))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((s) => ({
            key: s.key,
            title: getLocalizedText(s, 'title', lng),
            text: htmlParagraphs(getLocalizedText(s, 'body', lng)),
            image: pageImage(s.image, step1Img),
            alt: s.image ? getLocalizedText(s, 'imageAlt', lng) : '',
        }))
        .filter((s) => s.title);
};
