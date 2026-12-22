import './privacyPolicy.scss';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowUp, Info } from 'lucide-react';

import { PRIVACY, sectionParagraphs } from '../../../config/privacy.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';

/**
 * V2 Privacy policy (Figma 170:22797 · tablet 170:51885 · mobile 170:52183).
 * Head (eyebrow, H1, effective date once confirmed), then a sticky section nav
 * (288; a card on top below 1200) beside the readable legal column (720):
 * 01 Personal data · 02 Medical data · 03 Data protection. The nav marks the
 * section in view (aria-current). Legal paragraphs and the date come from
 * config/privacy.js; until the client supplies them a notice says so.
 */
function PrivacyPolicy() {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const titleRef = useRef(null);
    const [current, setCurrent] = useState(PRIVACY.sections[0].key);
    const lng = i18n.language;

    const sections = PRIVACY.sections.map((s) => ({ ...s, text: sectionParagraphs(s, lng) }));
    const pending = sections.some((s) => s.text.length === 0);
    const date = PRIVACY.effectiveDate
        ? new Intl.DateTimeFormat(lng.startsWith('az') ? 'en-GB' : lng, { day: 'numeric', month: 'numeric', year: 'numeric' })
            .format(new Date(PRIVACY.effectiveDate))
        : null;

    // Scroll-spy: the last section whose top has passed the upper third of the viewport.
    useEffect(() => {
        const nodes = PRIVACY.sections.map((s) => document.getElementById(`privacy-${s.key}`)).filter(Boolean);
        if (!nodes.length || typeof IntersectionObserver === 'undefined') return undefined;
        const observer = new IntersectionObserver(() => {
            const line = window.innerHeight / 3;
            let active = nodes[0].id;
            nodes.forEach((n) => { if (n.getBoundingClientRect().top <= line) active = n.id; });
            setCurrent(active.replace('privacy-', ''));
        }, { rootMargin: '0px 0px -66% 0px', threshold: [0, 1] });
        nodes.forEach((n) => observer.observe(n));
        return () => observer.disconnect();
    }, []);

    // "Geri qayıt": previous screen, or home when the page was opened directly.
    const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/'));
    const toTop = () => {
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        titleRef.current?.focus({ preventScroll: true });
    };

    const backButton = (
        <button type="button" className="pp-v2__back" onClick={goBack}>
            <ArrowLeft className="flip-rtl" size={20} strokeWidth={1.75} aria-hidden="true" />
            {t('privacyV2.back')}
        </button>
    );

    return (
        <div className="pp-v2 wrap">
            <title>{`${t('footer.privacy')} | Kliniken Allianz`}</title>
            <meta name="description" content={t('privacyV2.metaDescription')} />

            <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('footer.privacy') }]} />

            <header className="pp-v2__head">
                <p className="pp-v2__eyebrow">{t('privacyV2.eyebrow')}</p>
                <h1 ref={titleRef} tabIndex={-1} className="pp-v2__title">{t('footer.privacy')}</h1>
                {date && <p className="pp-v2__date">{t('privacyV2.effective', { date })}</p>}
            </header>

            <div className="pp-v2__doc">
                <nav className="pp-v2__nav" aria-labelledby="pp-nav-label">
                    <p id="pp-nav-label" className="pp-v2__nav-label">{t('privacyV2.sectionsLabel')}</p>
                    <ol className="pp-v2__nav-list">
                        {sections.map((s, i) => (
                            <li key={s.key}>
                                <a
                                    href={`#privacy-${s.key}`}
                                    className="pp-v2__nav-item"
                                    aria-current={current === s.key ? 'true' : undefined}
                                    onClick={() => setCurrent(s.key)}
                                >
                                    {String(i + 1).padStart(2, '0')} · {t(`privacyV2.sections.${s.key}.title`)}
                                </a>
                            </li>
                        ))}
                    </ol>
                    <div className="pp-v2__nav-back">{backButton}</div>
                </nav>

                <div className="pp-v2__column">
                    {pending && (
                        <div className="pp-v2__notice" role="note">
                            <Info size={20} strokeWidth={1.75} aria-hidden="true" />
                            <div>
                                <p className="pp-v2__notice-title">{t('privacyV2.pending.title')}</p>
                                <p className="pp-v2__notice-text">
                                    {t('privacyV2.pending.text')}{' '}
                                    <Link to="/contact">{t('privacyV2.pending.contact')}</Link>
                                </p>
                            </div>
                        </div>
                    )}

                    {sections.map((s, i) => (
                        <section key={s.key} id={`privacy-${s.key}`} className="pp-v2__section" aria-labelledby={`privacy-${s.key}-title`}>
                            <p className="pp-v2__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</p>
                            <h2 id={`privacy-${s.key}-title`} className="pp-v2__section-title">{t(`privacyV2.sections.${s.key}.title`)}</h2>
                            <p className="pp-v2__scope">{t(`privacyV2.sections.${s.key}.scope`)}</p>
                            {s.text.length > 0 && (
                                <div className="pp-v2__legal">
                                    {s.text.map((p, j) => <p key={j}>{p}</p>)}
                                </div>
                            )}
                        </section>
                    ))}

                    <div className="pp-v2__end">
                        <button type="button" className="pp-v2__top" onClick={toTop}>
                            <ArrowUp size={16} strokeWidth={1.75} aria-hidden="true" />
                            {t('privacyV2.toTop')}
                        </button>
                        {backButton}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default PrivacyPolicy;
