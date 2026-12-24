import './patterns.scss';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play } from 'lucide-react';

/**
 * Figma "Video frame · 16:9": a YouTube poster with a centred navy play disc.
 * Clicking swaps in the player (youtube-nocookie, autoplay), so nothing loads
 * from YouTube until the visitor asks for it.
 */
function VideoFrame({ id, title }) {
    const { t } = useTranslation();
    const [playing, setPlaying] = useState(false);

    return (
        <div className="p-video">
            {playing ? (
                <iframe
                    src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
                    title={title}
                    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                    allowFullScreen
                />
            ) : (
                <button type="button" className="p-video__poster" onClick={() => setPlaying(true)} aria-label={`${t('video.play')}: ${title}`}>
                    <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" />
                    <span className="p-video__play" aria-hidden="true">
                        <Play size={16} strokeWidth={1.75} fill="currentColor" />
                    </span>
                </button>
            )}
        </div>
    );
}

export default VideoFrame;
