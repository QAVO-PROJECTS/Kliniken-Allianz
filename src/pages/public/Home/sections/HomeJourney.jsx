import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import step1Img from '../../../../assets/v2/home/process-step-01.jpg';
import Media from '../../../../components/ds/Media.jsx';
import RichText from '../../../../components/ds/RichText.jsx';
import RoundButton from '../../../../components/ds/RoundButton.jsx';
import SectionHead from '../../../../components/ds/SectionHead.jsx';

// Figma names the photos process-step-01…04.jpg; only 01 is delivered so far.
const STEPS = [
    { key: 's1', image: step1Img },
    { key: 's2', image: step1Img },
    { key: 's3', image: step1Img },
    { key: 's4', image: step1Img },
];
const AUTOPLAY_MS = 6000;

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Figma "Necə işləyirik": step tabs, big step number, photo panel with autoplay. */
function HomeJourney() {
    const { t } = useTranslation();
    const [active, setActive] = useState(0);
    const [playing, setPlaying] = useState(() => !prefersReducedMotion());

    useEffect(() => {
        if (!playing) return undefined;
        const id = setTimeout(() => setActive((i) => (i + 1) % STEPS.length), AUTOPLAY_MS);
        return () => clearTimeout(id);
    }, [playing, active]);

    const go = (i) => setActive((i + STEPS.length) % STEPS.length);
    const step = STEPS[active];
    const number = String(active + 1).padStart(2, '0');

    const onTabKey = (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + STEPS.length) % STEPS.length;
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
                                    {t('homeV2.journey.stepLabel', { n: String(i + 1).padStart(2, '0'), title: t(`homeV2.journey.${s.key}`) })}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="h-journey__number" aria-hidden="true">
                        <span className="h-journey__eyebrow">{t('homeV2.journey.step')}</span>
                        <span key={number} className="h-journey__digits">{number}</span>
                    </div>

                    <div id="journey-panel" role="tabpanel" aria-labelledby={`journey-tab-${active}`} className="h-journey__panel">
                        <Media src={step.image} ratio="4 / 3" />
                        <h3 className="h-journey__title">{t(`homeV2.journey.${step.key}`)}</h3>
                        <p className="h-journey__desc">{t(`homeV2.journey.${step.key}d`)}</p>

                        <div className="h-journey__controls">
                            <div className="h-journey__row">
                                <RoundButton label={t('homeV2.common.prev')} onClick={() => go(active - 1)}>
                                    <ArrowLeft className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                                </RoundButton>
                                <RoundButton label={t('homeV2.common.next')} onClick={() => go(active + 1)}>
                                    <ArrowRight className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                                </RoundButton>
                                <span className="h-journey__count" aria-live="polite">{active + 1} / {STEPS.length}</span>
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
                                        '--step-from': `${(active / STEPS.length) * 100}%`,
                                        '--step-to': `${((active + 1) / STEPS.length) * 100}%`,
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
