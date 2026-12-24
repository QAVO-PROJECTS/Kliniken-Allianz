import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { useGetCustomerViewsByPagingQuery } from '../../../../api/userApi.js';
import { getLocalizedText } from '../../../../i18n/getLocalizedText.js';
import { reviewMeta, reviewQuote } from '../../Reviews/reviewDisplay.js';
import ReviewCard from '../../../../components/patterns/ReviewCard.jsx';
import RichText from '../../../../components/ds/RichText.jsx';
import RoundButton from '../../../../components/ds/RoundButton.jsx';
import SectionHead from '../../../../components/ds/SectionHead.jsx';

/**
 * Figma "Rəylər": horizontally scrolling review cards with prev / next controls.
 * The six newest text reviews (pinned ones first), each with "country · direction"
 * (older reviews: the patient's country).
 */
function HomeReviews() {
    const { t } = useTranslation();
    const { data } = useGetCustomerViewsByPagingQuery({ type: 'Text', page: 1, pageSize: 6 });
    const reviews = useMemo(() => (data?.data || []).filter((r) => reviewQuote(r)), [data]);
    const trackRef = useRef(null);
    const [edges, setEdges] = useState({ start: true, end: false });

    // Enable / disable the arrows from the scroll position (works in RTL too).
    useEffect(() => {
        const el = trackRef.current;
        if (!el) return undefined;
        const update = () => {
            const max = el.scrollWidth - el.clientWidth;
            const pos = Math.abs(el.scrollLeft);
            setEdges({ start: pos <= 2, end: pos >= max - 2 });
        };
        update();
        el.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => {
            el.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, [reviews.length]);

    if (!reviews.length) return null;

    const scroll = (dir) => {
        const el = trackRef.current;
        if (!el) return;
        const card = el.querySelector('li');
        const step = card ? card.getBoundingClientRect().width + 16 : el.clientWidth;
        const rtl = getComputedStyle(el).direction === 'rtl';
        el.scrollBy({ left: dir * step * (rtl ? -1 : 1), behavior: 'smooth' });
    };

    return (
        <section id="reviews" className="v2-section h-reviews" aria-labelledby="home-reviews-title">
            <div className="wrap">
                <SectionHead
                    id="home-reviews-title"
                    title={<RichText i18nKey="homeV2.reviews.title" />}
                    aside={t('homeV2.reviews.aside')}
                />

                <ul ref={trackRef} className="h-reviews__track" tabIndex={0} aria-label={t('nav.reviews')}>
                    {reviews.map((r) => (
                        <li key={r.id}>
                            <ReviewCard
                                quote={reviewQuote(r)}
                                name={getLocalizedText(r, 'customerName')}
                                meta={reviewMeta(r)}
                            />
                        </li>
                    ))}
                </ul>

                <div className="h-reviews__controls">
                    <RoundButton label={t('homeV2.common.prev')} onClick={() => scroll(-1)} disabled={edges.start}>
                        <ArrowLeft className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                    </RoundButton>
                    <RoundButton label={t('homeV2.common.next')} onClick={() => scroll(1)} disabled={edges.end}>
                        <ArrowRight className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                    </RoundButton>
                </div>
            </div>
        </section>
    );
}

export default HomeReviews;
