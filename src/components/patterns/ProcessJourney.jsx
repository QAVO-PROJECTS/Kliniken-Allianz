import './processJourney.scss';
import './patterns.scss';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import ArrowDot from '../ds/ArrowDot.jsx';
import Media from '../ds/Media.jsx';
import RoundButton from '../ds/RoundButton.jsx';

const pad = (n) => String(n).padStart(2, '0');

/**
 * Figma "Process Journey" (desktop) / "Process Step" accordion (tablet, mobile).
 * `steps` = [{ key, title, text?, image }]; `onApply(step, number)` opens the
 * inquiry for that step.
 *
 * Desktop (≥1200): vertical step tabs (arrow keys move), the big step number
 * and a panel with photo, title, optional text, "Müraciət et", Previous / Next
 * (disabled at the ends) and a progress bar.
 * Below 1200: an accordion, one step open at a time, the first open on load.
 * Both are rendered and CSS shows one, so the markup stays SSR-safe.
 */
function ProcessJourney({ steps, onApply, label }) {
    const { t } = useTranslation();
    const uid = useId();
    const [active, setActive] = useState(0);
    const [open, setOpen] = useState(0);
    const total = steps.length;
    const step = steps[active];

    const go = (i) => setActive(Math.min(Math.max(i, 0), total - 1));
    const onTabKey = (e) => {
        const keys = { ArrowDown: 1, ArrowUp: -1, Home: -total, End: total };
        if (!(e.key in keys)) return;
        e.preventDefault();
        const next = Math.min(Math.max(active + keys[e.key], 0), total - 1);
        go(next);
        document.getElementById(`${uid}-tab-${next}`)?.focus();
    };

    return (
        <div className="p-journey">
            {/* ── Desktop: tabs + number + panel ── */}
            <div className="p-journey__desktop">
                <div className="p-journey__steps">
                    <p className="p-journey__eyebrow" id={`${uid}-label`}>{label}</p>
                    <div role="tablist" aria-labelledby={`${uid}-label`} aria-orientation="vertical" onKeyDown={onTabKey}>
                        {steps.map((s, i) => (
                            <button
                                key={s.key}
                                id={`${uid}-tab-${i}`}
                                type="button"
                                role="tab"
                                aria-selected={i === active}
                                aria-controls={`${uid}-panel`}
                                tabIndex={i === active ? 0 : -1}
                                className={`p-journey__tab${i === active ? ' is-active' : ''}`}
                                onClick={() => go(i)}
                            >
                                <span className="p-journey__indicator" aria-hidden="true" />
                                {t('processV2.stepLabel', { n: pad(i + 1), title: s.title })}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="p-journey__number" aria-hidden="true">
                    <span className="p-journey__eyebrow p-journey__eyebrow--muted">{t('processV2.step')}</span>
                    <span key={active} className="p-journey__digits">{pad(active + 1)}</span>
                    <span className="p-journey__total">/ {pad(total)}</span>
                </div>

                <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${active}`} className="p-journey__panel">
                    <Media src={step.image} ratio="3 / 2" />
                    <h3 className="p-journey__title">{step.title}</h3>
                    {step.text && <p className="p-journey__text">{step.text}</p>}

                    <div className="p-journey__actions">
                        <button type="button" className="btn btn--primary btn--sm p-journey__cta" onClick={() => onApply(step, active + 1)}>
                            {t('clinicDetailV2.apply')}
                            <ArrowDot tone="glass" />
                        </button>
                        <div className="p-journey__nav">
                            <RoundButton label={t('processV2.prev')} onClick={() => go(active - 1)} disabled={active === 0}>
                                <ArrowLeft className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                            </RoundButton>
                            <span className="p-journey__count" aria-live="polite" dir="ltr">{pad(active + 1)} / {pad(total)}</span>
                            <RoundButton label={t('processV2.next')} onClick={() => go(active + 1)} disabled={active === total - 1}>
                                <ArrowRight className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                            </RoundButton>
                        </div>
                    </div>
                    <div className="p-journey__progress" aria-hidden="true">
                        <span style={{ width: `${((active + 1) / total) * 100}%` }} />
                    </div>
                </div>
            </div>

            {/* ── Tablet / mobile: accordion ── */}
            <ol className="p-journey__accordion">
                {steps.map((s, i) => {
                    const expanded = open === i;
                    const headId = `${uid}-acc-${i}`;
                    const panelId = `${uid}-accp-${i}`;
                    return (
                        <li key={s.key} className={`p-journey__item${expanded ? ' is-open' : ''}`}>
                            <h3 className="p-journey__item-heading">
                                <button
                                    type="button"
                                    id={headId}
                                    className="p-journey__item-head"
                                    aria-expanded={expanded}
                                    aria-controls={panelId}
                                    onClick={() => setOpen(expanded ? -1 : i)}
                                >
                                    <span className="p-journey__pill">{pad(i + 1)}</span>
                                    <span className="p-journey__item-title">{s.title}</span>
                                    <ChevronDown className="p-journey__chevron" size={24} strokeWidth={1.5} aria-hidden="true" />
                                </button>
                            </h3>
                            <div id={panelId} role="region" aria-labelledby={headId} className="p-journey__item-panel" hidden={!expanded}>
                                <Media src={s.image} ratio="3 / 2" />
                                {s.text && <p className="p-journey__text">{s.text}</p>}
                                <button type="button" className="p-soft-action" onClick={() => onApply(s, i + 1)}>
                                    {t('clinicDetailV2.apply')}
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}

export default ProcessJourney;
