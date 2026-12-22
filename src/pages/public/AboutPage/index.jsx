import './about.scss';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import { useGetAllClinicQuery, useGetAllSanatoriumQuery } from '../../../api/userApi.js';
import { ABOUT, localized } from '../../../config/about.js';
import { COUNTRIES } from '../../../config/countries.js';
import { SOCIAL_LINKS } from '../../../components/layout/contactInfo.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import SectionHead from '../../../components/ds/SectionHead.jsx';
import ArrowDot from '../../../components/ds/ArrowDot.jsx';
import Media from '../../../components/ds/Media.jsx';

/** The site is published in four languages (az · en · ru · ar). */
const LANGUAGE_COUNT = 4;

/**
 * V2 About (Figma 155:20116 · tablet 155:45862 · mobile 155:46294).
 * Split hero (eyebrow, company name, approved lead, CTA + WhatsApp, team
 * photo), Mission (the footer statement), Work principles, Team, Offices and
 * the metrics panel. Nothing is invented: legal name, team photo, team
 * members and office addresses come from config/about.js and their blocks
 * stay hidden until the client confirms them. Metrics show the same live
 * numbers as the home page (countries, hospitals and sanatoriums from the API).
 */
function AboutPage() {
    const { t, i18n } = useTranslation();
    const { openInquiry } = useInquiry();
    const { data: clinics } = useGetAllClinicQuery();
    const { data: sanatoriums } = useGetAllSanatoriumQuery();
    const lng = i18n.language;

    const team = ABOUT.team.filter((m) => m.name && m.photo);
    const offices = ABOUT.offices.filter((o) => localized(o.address, lng));
    const metrics = [
        { key: 'countries', value: COUNTRIES.length },
        { key: 'hospitals', value: clinics?.data?.length },
        { key: 'sanatoriums', value: sanatoriums?.data?.length },
        { key: 'languages', value: LANGUAGE_COUNT },
    ];

    return (
        <div className="ab-v2 wrap">
            <title>{`${t('aboutV2.metaTitle')} | Kliniken Allianz`}</title>
            <meta name="description" content={t('homeV2.hero.title')} />

            <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.about') }]} />

            <section className={`ab-v2__hero${ABOUT.teamPhoto ? '' : ' ab-v2__hero--text'}`} aria-labelledby="ab-title">
                <div className="ab-v2__intro">
                    <p className="ab-v2__eyebrow">{t('nav.about')}</p>
                    <h1 id="ab-title" className="ab-v2__title" translate="no">Kliniken Allianz</h1>
                    <p className="ab-v2__lead">{t('homeV2.hero.title')}</p>
                    {ABOUT.legalName && (
                        <dl className="ab-v2__legal">
                            <dt>{t('aboutV2.legalName')}</dt>
                            <dd translate="no">{ABOUT.legalName}</dd>
                        </dl>
                    )}
                    <div className="ab-v2__actions">
                        <button
                            type="button"
                            className="btn btn--primary"
                            onClick={() => openInquiry({ service: t('aboutV2.inquiryContext') })}
                        >
                            {t('aboutV2.apply')}
                            <ArrowDot tone="glass" />
                        </button>
                        <a href={SOCIAL_LINKS.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp">
                            <FaWhatsapp size={20} aria-hidden="true" />
                            {t('aboutV2.whatsapp')}
                        </a>
                    </div>
                </div>
                {ABOUT.teamPhoto && (
                    <Media className="ab-v2__photo" src={ABOUT.teamPhoto} alt={t('aboutV2.teamPhotoAlt')} ratio="4 / 5" priority />
                )}
            </section>

            <section className="ab-v2__section" aria-labelledby="ab-mission">
                <SectionHead id="ab-mission" title={t('aboutV2.mission.title')} />
                <p className="ab-v2__mission">{t('footer.tagline')}</p>
            </section>

            {ABOUT.principles.length > 0 && (
                <section className="ab-v2__section" aria-labelledby="ab-principles">
                    <SectionHead id="ab-principles" title={t('aboutV2.principles.title')} />
                    <ol className="ab-v2__principles">
                        {ABOUT.principles.map((key, i) => {
                            const text = t(`aboutV2.principles.items.${key}`, { defaultValue: '' });
                            return (
                                <li key={key} className="ab-v2__principle">
                                    <span className="ab-v2__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                                    <h3 className="ab-v2__card-title">{t(`aboutUs.section2.cards.${key}.title`)}</h3>
                                    {text && <p className="ab-v2__card-text">{text}</p>}
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            {team.length > 0 && (
                <section className="ab-v2__section" aria-labelledby="ab-team">
                    <SectionHead id="ab-team" title={t('aboutV2.team.title')} />
                    <ul className="ab-v2__team">
                        {team.map((m) => (
                            <li key={m.key || m.name} className="ab-v2__member">
                                <Media src={m.photo} alt={m.name} ratio="4 / 5" />
                                <p className="ab-v2__card-title" translate="no">{m.name}</p>
                                {localized(m.role, lng) && <p className="ab-v2__card-text">{localized(m.role, lng)}</p>}
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {offices.length > 0 && (
                <section className="ab-v2__section" aria-labelledby="ab-offices">
                    <SectionHead id="ab-offices" title={t('aboutV2.offices.title')} />
                    <ul className="ab-v2__offices">
                        {offices.map((o) => (
                            <li key={o.key} className="ab-v2__office">
                                <span className="ab-v2__office-icon" aria-hidden="true"><MapPin size={24} strokeWidth={1.5} /></span>
                                <p className="ab-v2__eyebrow">{t(`nav.${o.country}`)}</p>
                                <h3 className="ab-v2__office-title">{t(`aboutV2.offices.${o.key}`)}</h3>
                                <address className="ab-v2__office-address">{localized(o.address, lng)}</address>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="ab-v2__metrics" aria-labelledby="ab-metrics">
                <h2 id="ab-metrics" className="ab-v2__eyebrow">{t('aboutV2.metrics.title')}</h2>
                <dl className="ab-v2__metric-list">
                    {metrics.map((m) => (
                        <div key={m.key} className="ab-v2__metric">
                            <dt className="ab-v2__metric-label">{t(`aboutV2.metrics.${m.key}`)}</dt>
                            <dd className="ab-v2__metric-value">
                                {m.value ?? <span className="ab-v2__metric-pending" aria-label="…">—</span>}
                            </dd>
                        </div>
                    ))}
                </dl>
            </section>
        </div>
    );
}

export default AboutPage;
