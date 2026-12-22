import './patterns.scss';
import { forwardRef } from 'react';
import { Link } from '../../i18n/routing.jsx';
import ArrowDot from '../ds/ArrowDot.jsx';

/**
 * Figma "Specialty Card": icon tile + index on top, title and a text CTA below.
 * Mobile turns it into an 80px row (icon · title/CTA · arrow).
 * Renders a <Link> when `to` is given, otherwise a <button> (the "Digər" toggle).
 */
const SpecialtyCard = forwardRef(function SpecialtyCard(
    { to, icon: Icon, index, title, cta, active = false, ...buttonProps },
    ref,
) {
    const className = `p-spec-card${active ? ' is-active' : ''}`;
    const content = (
        <>
            <span className="p-spec-card__top">
                <span className="p-spec-card__icon" aria-hidden="true">{Icon && <Icon size={24} strokeWidth={1.5} />}</span>
                <span className="p-spec-card__index" aria-hidden="true">{index}</span>
            </span>
            <span className="p-spec-card__body">
                <span className="p-spec-card__title">{title}</span>
                <span className="p-spec-card__cta">
                    <span className="p-spec-card__cta-label">{cta}</span>
                    <ArrowDot tone={active ? 'brand' : 'soft'} />
                </span>
            </span>
        </>
    );

    if (to) {
        return <Link ref={ref} to={to} className={className}>{content}</Link>;
    }
    return <button ref={ref} type="button" className={className} {...buttonProps}>{content}</button>;
});

export default SpecialtyCard;
