import './galleryViewer.scss';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import RoundButton from '../ds/RoundButton.jsx';

const SWIPE_MIN = 40;

/**
 * Figma "Fotoqalereya — önizləmə (Gallery Viewer)" (112:10544 · 112:19023 · 112:19107):
 * a native modal <dialog> with the title, an "n / total" counter, the stage
 * with prev / next buttons (hidden on mobile, where the strip scrolls and the
 * stage takes a swipe) and a thumbnail strip. Arrow keys change the slide;
 * Escape or the backdrop closes it, and focus returns to the opener.
 * Mount it only while open: `{open && <GalleryViewer … onClose />}`.
 */
function GalleryViewer({ images, startIndex = 0, alt, alts, onClose }) {
    const { t } = useTranslation();
    const dialogRef = useRef(null);
    const downOnBackdrop = useRef(false); // see InquiryModal: ignore drags that end on the backdrop
    const stripRef = useRef(null);
    const touchX = useRef(null);
    const [index, setIndex] = useState(startIndex);
    const count = images.length;
    const many = count > 1;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        const opener = document.activeElement;
        dialog.showModal();
        document.documentElement.classList.add('gv-open');
        return () => {
            document.documentElement.classList.remove('gv-open');
            if (opener instanceof HTMLElement) opener.focus();
        };
    }, []);

    // Keep the selected thumbnail in view inside the strip (not the page).
    useEffect(() => {
        const strip = stripRef.current;
        const thumb = strip?.children[index];
        if (!strip || !thumb) return;
        const start = thumb.offsetLeft - strip.offsetLeft;
        if (start < strip.scrollLeft || start + thumb.offsetWidth > strip.scrollLeft + strip.clientWidth) {
            strip.scrollTo({ left: start - (strip.clientWidth - thumb.offsetWidth) / 2, behavior: 'smooth' });
        }
    }, [index]);

    const go = (step) => setIndex((i) => (i + step + count) % count);
    const rtl = () => document.documentElement.dir === 'rtl';

    const onKeyDown = (e) => {
        if (!many || e.target.closest?.('input, textarea')) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            // In RTL the "next" image sits on the left.
            go((e.key === 'ArrowRight') !== rtl() ? 1 : -1);
        }
    };

    const onTouchStart = (e) => { touchX.current = e.touches[0].clientX; };
    const onTouchEnd = (e) => {
        if (touchX.current == null || !many) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) >= SWIPE_MIN) go((dx < 0) !== rtl() ? 1 : -1);
    };

    return (
        <dialog
            ref={dialogRef}
            className="gv"
            aria-labelledby="gv-title"
            onClose={onClose}
            onKeyDown={onKeyDown}
            onPointerDown={(e) => { downOnBackdrop.current = e.target === dialogRef.current; }}
            onClick={(e) => { if (e.target === dialogRef.current && downOnBackdrop.current) dialogRef.current.close(); }}
        >
            <div className="gv__inner">
                <div className="gv__head">
                    <h2 id="gv-title" className="gv__title">{t('gallery.title')}</h2>
                    <span className="gv__counter" aria-live="polite" dir="ltr">{index + 1} / {count}</span>
                    <RoundButton label={t('gallery.close')} className="gv__close" onClick={() => dialogRef.current?.close()}>
                        <X size={18} strokeWidth={1.75} aria-hidden="true" />
                    </RoundButton>
                </div>

                <div className="gv__stage">
                    {many && (
                        <RoundButton label={t('gallery.prev')} className="gv__nav" onClick={() => go(-1)}>
                            <ChevronLeft className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                        </RoundButton>
                    )}
                    <div className="gv__image" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                        <img src={images[index]} alt={alts?.[index] || t('gallery.imageAlt', { name: alt, n: index + 1, count })} />
                    </div>
                    {many && (
                        <RoundButton label={t('gallery.next')} className="gv__nav" onClick={() => go(1)}>
                            <ChevronRight className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                        </RoundButton>
                    )}
                </div>

                {many && (
                    <ul ref={stripRef} className="gv__strip">
                        {images.map((src, i) => (
                            <li key={`${i}-${src}`}>
                                <button
                                    type="button"
                                    className="gv__thumb"
                                    aria-current={i === index ? 'true' : undefined}
                                    aria-label={t('gallery.show', { n: i + 1 })}
                                    onClick={() => setIndex(i)}
                                >
                                    <img src={src} alt="" loading="lazy" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </dialog>
    );
}

export default GalleryViewer;
