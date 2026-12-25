import './about.scss';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import { useGetAllMetricsQuery, useGetAllTeamMembersQuery } from '../../../api/userApi.js';
import { teamPhotoUrl } from '../../../features/team/teamApi.js';
import { ABOUT, localized } from '../../../config/about.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import { htmlListItems, htmlParagraphs, usePage } from '../../../features/site/pageContent.js';
import { useWhatsAppHref } from '../../../features/whatsapp/whatsappLink.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import SectionHead from '../../../components/ds/SectionHead.jsx';
import ArrowDot from '../../../components/ds/ArrowDot.jsx';
import Media from '../../../components/ds/Media.jsx';
import SeoTags from '../../../features/site/SeoTags.jsx';

// The About page's metrics until the API answers (values pending).
const PENDING = ['countries', 'hospitals', 'sanatoriums', 'languages'];
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
const sectionId = (key) => `ab-${String(key).replace(/[^a-z0-9-]/gi, '-')}`;

/**
 * V2 About (Figma 155:20116 · tablet 155:45862 · mobile 155:46294).
 * Split hero (eyebrow, company name, approved lead, CTA + WhatsApp, team
 * photo), Mission (the footer statement), Work principles, Team, Offices and
 * the metrics panel. Nothing is invented: legal name, team photo, team
 * members and office addresses come from config/about.js and their blocks
 * stay hidden until the client confirms them. Metrics are the published ones
 * placed on this page (GET /Metric/get-all-metrics?placement=About).
 * Texts come from the CMS page "about" (title*, intro*, sections mission ·
 * principles · team): a section without text is not shown, a principle is one
 * item of the principles list. Until the page arrives the texts above show.
 * Offices are not in the API and stay as they are.
 * Team members come from the CMS "Komandamız" (GET /TeamMember/get-all-team-members: published,
 * in sortOrder); until it answers with members, config/about.js `team` is used.
 */
function AboutPage() {
    const { t, i18n } = useTranslation();
    const { openInquiry } = useInquiry();
    const { page, text } = usePage('about');
    const whatsapp = useWhatsAppHref();
    const { data: metricData } = useGetAllMetricsQuery({ placement: 'About' });
    const { data: teamData } = useGetAllTeamMembersQuery();
    const lng = i18n.language;

    const apiTeam = Array.isArray(teamData?.data)
        ? [...teamData.data].sort(bySortOrder).map((m) => ({
            key: m.id,
            name: m.fullName,
            role: getLocalizedText(m, 'position', lng),
            photo: teamPhotoUrl(m.photo),
        }))
        : [];
    const team = (apiTeam.length ? apiTeam : ABOUT.team).filter((m) => m.name && m.photo);
    const offices = ABOUT.offices.filter((o) => localized(o.address, lng));
    const metrics = Array.isArray(metricData?.data)
        ? [...metricData.data].sort(bySortOrder).map((m) => ({ key: m.key, label: getLocalizedText(m, 'label', lng), value: m.value }))
        : PENDING.map((key) => ({ key, label: t(`aboutV2.metrics.${key}`), value: undefined }));

    // The page's sections in their order: { key, title, paragraphs, items }.
    const blocks = (page
        ? [...(page.sections ?? [])].sort(bySortOrder).map((s) => {
            const body = getLocalizedText(s, 'body', lng);
            const items = s.key === 'principles' ? htmlListItems(body) : [];
            return { key: s.key, title: getLocalizedText(s, 'title', lng), items, paragraphs: items.length ? [] : htmlParagraphs(body) };
        })
        : [
            { key: 'mission', title: t('aboutV2.mission.title'), items: [], paragraphs: [t('footer.tagline')] },
            {
                key: 'principles',
                title: t('aboutV2.principles.title'),
                items: ABOUT.principles.map((key) => ({ title: t(`aboutUs.section2.cards.${key}.title`), text: t(`aboutV2.principles.items.${key}`, { defaultValue: '' }) })),
                paragraphs: [],
            },
            { key: 'team', title: t('aboutV2.team.title'), items: [], paragraphs: [] },
        ]).filter((b) => b.items.length || b.paragraphs.length || (b.key === 'team' && team.length));

    return (
        <div className="ab-v2 wrap">
            <SeoTags title={`${t('aboutV2.metaTitle')} | Kliniken Allianz`} description={t('homeV2.hero.title')} />

            <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.about') }]} />

            <section className={`ab-v2__hero${ABOUT.teamPhoto ? '' : ' ab-v2__hero--text'}`} aria-labelledby="ab-title">
                <div className="ab-v2__intro">
                    <p className="ab-v2__eyebrow">{text('title', t('nav.about'))}</p>
                    <h1 id="ab-title" className="ab-v2__title" translate="no">Kliniken Allianz</h1>
                    <p className="ab-v2__lead">{text('intro', t('homeV2.hero.title'))}</p>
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
                        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp">
                            <FaWhatsapp size={20} aria-hidden="true" />
                            {t('aboutV2.whatsapp')}
                        </a>
                    </div>
                </div>
                {ABOUT.teamPhoto && (
                    <Media className="ab-v2__photo" src={ABOUT.teamPhoto} alt={t('aboutV2.teamPhotoAlt')} ratio="4 / 5" priority />
                )}
            </section>

            {blocks.map((b) => (
                <section key={b.key} className="ab-v2__section" aria-labelledby={sectionId(b.key)}>
                    <SectionHead id={sectionId(b.key)} title={b.title} />
                    {b.paragraphs.map((p, i) => <p key={i} className="ab-v2__mission">{p}</p>)}
                    {b.items.length > 0 && (
                        <ol className="ab-v2__principles">
                            {b.items.map((item, i) => (
                                <li key={i} className="ab-v2__principle">
                                    <span className="ab-v2__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                                    <h3 className="ab-v2__card-title">{item.title}</h3>
                                    {item.text && <p className="ab-v2__card-text">{item.text}</p>}
                                </li>
                            ))}
                        </ol>
                    )}
                    {b.key === 'team' && team.length > 0 && (
                        <ul className="ab-v2__team">
                            {team.map((m) => (
                                <li key={m.key || m.name} className="ab-v2__member">
                                    <Media src={m.photo} alt={m.name} ratio="4 / 5" />
                                    <p className="ab-v2__card-title" translate="no">{m.name}</p>
                                    {localized(m.role, lng) && <p className="ab-v2__card-text">{localized(m.role, lng)}</p>}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            ))}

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

            {metrics.length > 0 && <section className="ab-v2__metrics" aria-labelledby="ab-metrics">
                <h2 id="ab-metrics" className="ab-v2__eyebrow">{t('aboutV2.metrics.title')}</h2>
                <dl className="ab-v2__metric-list">
                    {metrics.map((m) => (
                        <div key={m.key} className="ab-v2__metric">
                            <dt className="ab-v2__metric-label">{m.label}</dt>
                            <dd className="ab-v2__metric-value">
                                {m.value ?? <span className="ab-v2__metric-pending" aria-label="…">—</span>}
                            </dd>
                        </div>
                    ))}
                </dl>
            </section>}
        </div>
    );
}

export default AboutPage;
