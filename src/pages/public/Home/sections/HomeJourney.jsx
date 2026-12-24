import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { usePage } from '../../../../features/site/pageContent.js';
import { homeSteps } from './homeSteps.js';
import Media from '../../../../components/ds/Media.jsx';
import RichText from '../../../../components/ds/RichText.jsx';
import RoundButton from '../../../../components/ds/RoundButton.jsx';
import SectionHead from '../../../../components/ds/SectionHead.jsx';

const AUTOPLAY_MS = 6000;

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Figma "Necə işləyirik": step tabs, big step number, photo panel with autoplay. The steps are
 * the CMS page's journeyStep1…4 (a hidden one is left out); with none the section is not shown.
 */
function HomeJourney() {
    const { t } = useTranslation();
    const { page, lng } = usePage('home');
    const STEPS = homeSteps(page, lng, t);
    const [selected, setActive] = useState(0);
    const [playing, setPlaying] = useState(() => !prefersReducedMotion());
    const count = STEPS.length;
    // The steps can change when the page arrives: stay within them.
    const active = count ? Math.min(selected, count - 1) : 0;

    useEffect(() => {
        if (!playing || count < 2) return undefined;
        const id = setTimeout(() => setActive((i) => (Math.min(i, count - 1) + 1) % count), AUTOPLAY_MS);
        return () => clearTimeout(id);
    }, [playing, active, count]);

    if (!count) return null;

    const go = (i) => setActive((i + count) % count);
    const step = STEPS[active];
    const number = String(active + 1).padStart(2, '0');

    const onTabKey = (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + count) % count;
        go(next);
        document.getElementById(`journey-tab-${next}`)?.focus();
    };

    return (
        <section id="process" className="v2-section h-journey" aria-labelledby="home-journey-title">
            <div className="wrap">
                <SectionHead
                    id="home-journey-title"
                    title={<RichText i18nKey="homeV2.journey.title" />}
                    aside={t('homeV2.journey.aside')}
                />

                <div className="h-journey__body">
                    <div className="h-journey__steps">
                        <p className="h-journey__eyebrow" id="journey-steps">{t('homeV2.journey.steps')}</p>
                        <div role="tablist" aria-labelledby="journey-steps" aria-orientation="vertical" onKeyDown={onTabKey}>
                            {STEPS.map((s, i) => (
                                <button
                                    key={s.key}
                                    id={`journey-tab-${i}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={i === active}
                                    aria-controls="journey-panel"
                                    tabIndex={i === active ? 0 : -1}
                                    className={`h-journey__tab${i === active ? ' is-active' : ''}`}
                                    onClick={() => go(i)}
                                >
                                    <span className="h-journey__indicator" aria-hidden="true" />
                                    {t('homeV2.journey.stepLabel', { n: String(i + 1).padStart(2, '0'), title: s.title })}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="h-journey__number" aria-hidden="true">
                        <span className="h-journey__eyebrow">{t('homeV2.journey.step')}</span>
                        <span key={number} className="h-journey__digits">{number}</span>
                    </div>

                    <div id="journey-panel" role="tabpanel" aria-labelledby={`journey-tab-${active}`} className="h-journey__panel">
                        <Media src={step.image} alt={step.alt} ratio="4 / 3" />
                        <h3 className="h-journey__title">{step.title}</h3>
                        {step.text.map((p, i) => <p key={i} className="h-journey__desc">{p}</p>)}

                        <div className="h-journey__controls">
                            <div className="h-journey__row">
                                <RoundButton label={t('homeV2.common.prev')} onClick={() => go(active - 1)}>
                                    <ArrowLeft className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                                </RoundButton>
                                <RoundButton label={t('homeV2.common.next')} onClick={() => go(active + 1)}>
                                    <ArrowRight className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                                </RoundButton>
                                <span className="h-journey__count" aria-live="polite">{active + 1} / {count}</span>
                                <button
                                    type="button"
                                    className="h-journey__pause"
                                    aria-pressed={!playing}
                                    onClick={() => setPlaying((v) => !v)}
                                >
                                    {playing ? t('homeV2.journey.pause') : t('homeV2.journey.play')}
                                </button>
                            </div>
                            <div className="h-journey__progress" aria-hidden="true">
                                <span
                                    key={`${active}-${playing}`}
                                    className={`h-journey__bar${playing ? ' is-playing' : ''}`}
                                    style={{
                                        '--step-from': `${(active / count) * 100}%`,
                                        '--step-to': `${((active + 1) / count) * 100}%`,
                                        '--autoplay': `${AUTOPLAY_MS}ms`,
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default HomeJourney;
