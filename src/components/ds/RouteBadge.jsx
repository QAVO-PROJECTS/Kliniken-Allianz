import './ds.scss';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDownRight } from 'lucide-react';

/**
 * Figma "Route Badge": 128px white disc with the three countries set on a
 * circle and an arrow in the middle. Decorative, so hidden from assistive tech.
 * Arabic does not shape well on an SVG path, so RTL shows a plain dashed ring.
 */
function RouteBadge({ className = '' }) {
    const { t, i18n } = useTranslation();
    const pathId = useId().replace(/:/g, '');
    const rtl = i18n.dir() === 'rtl';
    return (
        <span className={`ds-route-badge ${className}`} aria-hidden="true">
            <svg viewBox="0 0 128 128" className="ds-route-badge__ring">
                {rtl ? (
                    <circle cx="64" cy="64" r="46" className="ds-route-badge__dash" />
                ) : (
                    <>
                        <defs>
                            <path id={pathId} d="M64,64 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
                        </defs>
                        <text>
                            <textPath href={`#${pathId}`} textLength="289" lengthAdjust="spacing">
                                {t('homeV2.common.routeBadge')}
                            </textPath>
                        </text>
                    </>
                )}
            </svg>
            <span className="ds-route-badge__center">
                <ArrowDownRight className="flip-rtl" size={22} strokeWidth={1.75} />
            </span>
        </span>
    );
}

export default RouteBadge;
