import './detailHero.scss';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Expand, MapPin } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { useWhatsAppHref } from '../../features/whatsapp/whatsappLink.js';
import HeroTag from '../ds/HeroTag.jsx';
import ArrowDot from '../ds/ArrowDot.jsx';
import GalleryViewer from './GalleryViewer.jsx';

const THUMBS = 4;

/**
 * Head of a V2 detail page: hero tag, H1 and the location line.
 * Put `className="p-detail"` on the page root for the element resets.
 */
export function DetailHead({ tag, title, location }) {
    return (
        <header className="p-detail__head">
            {tag && <HeroTag>{tag}</HeroTag>}
            <h1 className="p-detail__title">{title}</h1>
            {location && (
                <p className="p-detail__location">
                    <MapPin size={24} strokeWidth={1.5} aria-hidden="true" />
                    {location}
                </p>
            )}
        </header>
    );
}

/**
 * Photo gallery of a detail page: the main image plus up to 4 thumbnails,
 * each opening the Gallery Viewer at its index.
 * variant "split" (default) sits beside the about panel (3:2 main, 4:3 thumbs);
 * "landscape" (Figma "Landscape Gallery", tour detail) spans the row with a
 * 16:9 main image and wide thumbnails, which are dropped below 768.
 * `alts` (optional, same order as `images`): the API's alt text per photo;
 * an empty one falls back to the record name.
 */
export function DetailGallery({ images, name, alts, variant = 'split' }) {
    const { t } = useTranslation();
    const [viewerAt, setViewerAt] = useState(null);
    if (!images.length) return null;

    return (
        <section className={`p-detail__gallery p-detail__gallery--${variant}`} aria-label={t('gallery.title')}>
            <div className="p-detail__main">
                <button type="button" className="p-detail__main-btn" aria-label={t('gallery.open')} onClick={() => setViewerAt(0)}>
                    <img src={images[0]} alt={alts?.[0] || name} fetchPriority="high" />
                </button>
                <span className="p-detail__expand" aria-hidden="true">
                    <Expand size={18} strokeWidth={1.75} />
                </span>
                <span className="p-detail__count" aria-hidden="true">
                    {t('gallery.count', { count: images.length })}
                </span>
            </div>
            {images.length > 1 && (
                <ul className="p-detail__thumbs">
                    {images.slice(1, 1 + THUMBS).map((src, i) => (
                        <li key={`${i}-${src}`}>
                            <button
                                type="button"
                                className="p-detail__thumb"
                                aria-label={t('gallery.show', { n: i + 2 })}
                                onClick={() => setViewerAt(i + 1)}
                            >
                                <img src={src} alt="" loading="lazy" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {viewerAt !== null && (
                <GalleryViewer images={images} startIndex={viewerAt} alt={name} alts={alts} onClose={() => setViewerAt(null)} />
            )}
        </section>
    );
}

/**
 * Figma "Hero · split": the photo gallery beside the "… haqqında" panel
 * (eyebrow, clamped description, fact rows, "Müraciət et", WhatsApp, note).
 * The panel takes the whole row when there are no photos.
 */
export function DetailHero({ images, alts, name, eyebrow, description, facts = [], onApply, applyLabel, whatsappLabel, note }) {
    return (
        <div className="p-detail__hero">
            <DetailGallery images={images} alts={alts} name={name} />

            <aside className="p-detail__about" aria-labelledby="p-detail-about">
                <div className="p-detail__about-text">
                    <h2 id="p-detail-about" className="p-detail__eyebrow">{eyebrow}</h2>
                    {description && <ClampedText text={description} />}
                </div>

                {facts.length > 0 && <DetailFacts facts={facts} />}

                <DetailActions onApply={onApply} applyLabel={applyLabel} whatsappLabel={whatsappLabel} note={note} />
            </aside>
        </div>
    );
}

/** Fact rows (label · value) of a detail panel. */
export function DetailFacts({ facts }) {
    return (
        <dl className="p-detail__facts">
            {facts.map((f) => (
                <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** "Müraciət et" (primary, block), "WhatsApp-a yazın" and the prefill note. */
export function DetailActions({ onApply, applyLabel, whatsappLabel, note }) {
    const whatsapp = useWhatsAppHref();
    return (
        <div className="p-detail__actions">
            <button type="button" className="btn btn--primary btn--block p-detail__cta" onClick={onApply}>
                {applyLabel}
                <ArrowDot tone="glass" />
            </button>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp btn--block">
                <FaWhatsapp size={20} aria-hidden="true" />
                {whatsappLabel}
            </a>
            {note && <p className="p-detail__note">{note}</p>}
        </div>
    );
}

/**
 * Approved descriptions run far longer than the design's short slot, so the
 * text is clamped to 8 lines with a "Read more" toggle that appears only when
 * it actually overflows.
 */
function ClampedText({ text }) {
    const { t } = useTranslation();
    const ref = useRef(null);
    const [open, setOpen] = useState(false);
    const [overflows, setOverflows] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || open) return undefined;
        const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
        check();
        const ro = new ResizeObserver(check);
        ro.observe(el);
        return () => ro.disconnect();
    }, [text, open]);

    return (
        <>
            <p ref={ref} id="p-detail-desc" className={`p-detail__desc${open ? '' : ' is-clamped'}`}>{text}</p>
            {(overflows || open) && (
                <button
                    type="button"
                    className="p-detail__desc-toggle"
                    aria-expanded={open}
                    aria-controls="p-detail-desc"
                    onClick={() => setOpen((v) => !v)}
                >
                    {open ? t('common.readLess') : t('common.readMore')}
                </button>
            )}
        </>
    );
}
