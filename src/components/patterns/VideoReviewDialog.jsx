import './videoReviewDialog.scss';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import RoundButton from '../ds/RoundButton.jsx';

/**
 * Figma "Video rəy — dialoq" (139:18988): a native modal <dialog> with the "Video rəy"
 * eyebrow, the close button, the video in a 4:5 frame, the title and the transcript
 * (the text alternative of the video). `src` is a video file URL; `youtube` a YouTube id
 * and `vimeo` a Vimeo player URL for a review saved as a link. Escape or the backdrop closes it and focus goes back to
 * the card. Mount it only while open: `{open && <VideoReviewDialog … onClose />}`.
 */
function VideoReviewDialog({ src, youtube, vimeo, poster, title, transcript, onClose }) {
    const { t } = useTranslation();
    const dialogRef = useRef(null);
    const downOnBackdrop = useRef(false); // a drag that ends on the backdrop does not close it

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        const opener = document.activeElement;
        dialog.showModal();
        document.documentElement.classList.add('vr-open');
        return () => {
            document.documentElement.classList.remove('vr-open');
            if (opener instanceof HTMLElement) opener.focus();
        };
    }, []);

    const label = title || t('reviewsV2.video.tag');

    return (
        <dialog
            ref={dialogRef}
            className="vr"
            aria-label={label}
            onClose={onClose}
            onPointerDown={(e) => { downOnBackdrop.current = e.target === dialogRef.current; }}
            onClick={(e) => { if (e.target === dialogRef.current && downOnBackdrop.current) dialogRef.current.close(); }}
        >
            <div className="vr__inner">
                <div className="vr__head">
                    <p className="vr__eyebrow">{t('reviewsV2.video.tag')}</p>
                    <RoundButton label={t('gallery.close')} className="vr__close" onClick={() => dialogRef.current?.close()}>
                        <X size={18} strokeWidth={1.75} aria-hidden="true" />
                    </RoundButton>
                </div>
                <div className="vr__frame">
                    {youtube ? (
                        <iframe
                            src={`https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0`}
                            title={label}
                            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                            allowFullScreen
                        />
                    ) : vimeo ? (
                        <iframe
                            src={`${vimeo}${vimeo.includes('?') ? '&' : '?'}autoplay=1&dnt=1`}
                            title={label}
                            allow="autoplay; fullscreen; picture-in-picture"
                            allowFullScreen
                        />
                    ) : (
                        // No captions track: the transcript below is the text alternative.
                        <video src={src} poster={poster || undefined} controls autoPlay playsInline preload="metadata" />
                    )}
                </div>
                {title && <h2 className="vr__title">{title}</h2>}
                {transcript && (
                    <div className="vr__transcript">
                        <h3 className="visually-hidden">{t('reviewsV2.video.transcript')}</h3>
                        <p>{transcript}</p>
                    </div>
                )}
            </div>
        </dialog>
    );
}

export default VideoReviewDialog;
