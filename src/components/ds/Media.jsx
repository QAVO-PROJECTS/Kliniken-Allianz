import './ds.scss';
import { useState } from 'react';
import { ImageOff } from 'lucide-react';

/**
 * Figma media frame: fixed aspect ratio, 24px radius. Falls back to a quiet
 * icon block when the API image is missing or fails to load.
 */
function Media({ src, alt = '', ratio = '3 / 2', className = '', icon: Icon = ImageOff, priority = false, children }) {
    const [failedSrc, setFailedSrc] = useState(null);
    const ok = src && failedSrc !== src;
    return (
        <div className={`ds-media ${className}`} style={{ aspectRatio: ratio }}>
            {ok ? (
                <img
                    src={src}
                    alt={alt}
                    loading={priority ? 'eager' : 'lazy'}
                    fetchPriority={priority ? 'high' : undefined}
                    decoding="async"
                    onError={() => setFailedSrc(src)}
                />
            ) : (
                <span className="ds-media__fallback" aria-hidden="true"><Icon size={32} strokeWidth={1.5} /></span>
            )}
            {children}
        </div>
    );
}

export default Media;
