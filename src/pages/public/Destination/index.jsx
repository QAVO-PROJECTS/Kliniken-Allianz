import '../Destinations/destinations.scss';
import { useId, useRef, useState } from 'react';
import { Link, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';

import { findCountry } from '../../../config/countries.js';
import { DESTINATION_SPECIALTIES, SPECIALTY_ICONS } from '../../../config/specialties.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import PageHead from '../../../components/patterns/PageHead.jsx';
import SpecialtyCard from '../../../components/patterns/SpecialtyCard.jsx';
import SectionHead from '../../../components/ds/SectionHead.jsx';
import Media from '../../../components/ds/Media.jsx';
import ArrowDot from '../../../components/ds/ArrowDot.jsx';
import NotFound from '../NotFound/index.jsx';
import { useWhatsAppTemplate } from '../../../features/whatsapp/whatsappLink.js';
import sanatoriumImg from '../../../assets/v2/home/wellness.jpg';
import SeoTags from '../../../features/site/SeoTags.jsx';

const pad = (n) => String(n).padStart(2, '0');

/**
 * V2 country page "İxtisas seçimi" (Figma 76:3358 Germany, 89:10098 Turkey,
 * 96:5527 / 96:9415 Azerbaijan). Every specialty opens the inquiry form with
 * İstiqamət + İxtisas prefilled. Azerbaijan adds the Sanatoriums feature card
 * and a "Digər" card that expands the other-specialties panel.
 */
function Destination() {
    const { country: slug } = useParams();
    const { t } = useTranslation();
    const { openInquiry } = useInquiry();
    const country = findCountry(slug);
    const config = country ? DESTINATION_SPECIALTIES[country.key] : null;

    const [otherOpen, setOtherOpen] = useState(false);
    const otherToggleRef = useRef(null);
    const panelId = useId();
    // WhatsApp: the country's template (its key is the country's key).
    useWhatsAppTemplate(country?.key ?? null);

    if (!country || !config) return <NotFound />;

    const key = country.key;
    const name = t(`nav.${key}`);
    const title = t(`destinationsV2.country.${key}.title`);
    const apply = (specialty) => () => openInquiry({ destination: key, specialty });

    const closeOther = () => {
        setOtherOpen(false);
        otherToggleRef.current?.focus();
    };

    // Index numbers run across the featured card, the cards and "Digər".
    let index = 0;

    return (
        <div className="dest-v2">
            <SeoTags title={`${title} | Kliniken Allianz`} />

            <section className="dest-v2__intro dest-v2__intro--country wrap" aria-labelledby="destination-title">
                <PageHead
                    id="destination-title"
                    crumbs={[
                        { label: t('nav.home'), to: '/' },
                        { label: t('nav.destinations'), to: '/destinations' },
                        { label: name },
                    ]}
                    title={title}
                    kicker={t(`destinationsV2.country.${key}.kicker`)}
                    intro={t(`destinationsV2.country.${key}.intro`)}
                />

                <Media
                    src={country.wide}
                    ratio={null}
                    alt={t(`destinationsV2.country.${key}.photoAlt`)}
                    className="dest-v2__wide"
                    priority
                />

                <div className="dest-v2__specialties">
                    <SectionHead
                        id="specialties-title"
                        title={t('destinationsV2.specialtiesTitle')}
                        aside={t(`destinationsV2.country.${key}.aside`)}
                    />

                    <ul className="dest-v2__grid" aria-labelledby="specialties-title">
                        {config.featured && (
                            <li className="dest-v2__featured-slot">
                                <Link to={config.featured.to} className="dest-v2__featured">
                                    <span className="dest-v2__featured-content">
                                        <span className="dest-v2__featured-top">
                                            <span className="p-spec-card__icon" aria-hidden="true">
                                                <FeaturedIcon name={config.featured.key} />
                                            </span>
                                            <span className="dest-v2__featured-index" aria-hidden="true">{pad(++index)}</span>
                                        </span>
                                        <span className="dest-v2__featured-body">
                                            <span className="dest-v2__featured-eyebrow">{t('destinationsV2.featured.sanatoriums.eyebrow')}</span>
                                            <span className="dest-v2__featured-title">{t('destinationsV2.featured.sanatoriums.title')}</span>
                                            <span className="dest-v2__featured-desc">{t('destinationsV2.featured.sanatoriums.description')}</span>
                                            <span className="dest-v2__featured-cta">
                                                {t('destinationsV2.featured.sanatoriums.cta')}
                                                <ArrowDot tone="glass" />
                                            </span>
                                        </span>
                                    </span>
                                    <Media src={sanatoriumImg} ratio={null} className="dest-v2__featured-media" />
                                </Link>
                            </li>
                        )}

                        {config.cards.map((specialty) => (
                            <li key={specialty}>
                                <SpecialtyCard
                                    onClick={apply(specialty)}
                                    icon={SPECIALTY_ICONS[specialty]}
                                    index={pad(++index)}
                                    title={t(`specialties.${specialty}`)}
                                    cta={t('destinationsV2.apply')}
                                />
                            </li>
                        ))}

                        {config.other && (
                            <li>
                                <SpecialtyCard
                                    ref={otherToggleRef}
                                    icon={SPECIALTY_ICONS.other}
                                    index={pad(++index)}
                                    title={t('destinationsV2.other.title')}
                                    cta={otherOpen ? t('destinationsV2.other.close') : t('destinationsV2.other.open')}
                                    active={otherOpen}
                                    aria-expanded={otherOpen}
                                    aria-controls={panelId}
                                    onClick={() => setOtherOpen((v) => !v)}
                                />
                            </li>
                        )}

                        {config.other && otherOpen && (
                            <li className="dest-v2__panel-slot">
                                <div
                                    id={panelId}
                                    className="dest-v2__panel"
                                    role="region"
                                    aria-labelledby={`${panelId}-title`}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Escape') {
                                            e.stopPropagation();
                                            closeOther();
                                        }
                                    }}
                                >
                                    <div className="dest-v2__panel-head">
                                        <div className="dest-v2__panel-text">
                                            <h3 id={`${panelId}-title`} className="dest-v2__panel-title">{t('destinationsV2.other.panelTitle')}</h3>
                                            <p className="dest-v2__panel-desc">{t('destinationsV2.other.panelDesc')}</p>
                                        </div>
                                        <button type="button" className="btn btn--secondary btn--sm dest-v2__panel-close" onClick={closeOther}>
                                            {t('destinationsV2.other.close')}
                                        </button>
                                    </div>
                                    <ul className="dest-v2__options">
                                        {config.other.map((specialty) => (
                                            <li key={specialty}>
                                                <button type="button" className="p-spec-option" onClick={apply(specialty)}>
                                                    {t(`specialties.${specialty}`)}
                                                    <ArrowDot />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </li>
                        )}
                    </ul>
                </div>
            </section>
        </div>
    );
}

function FeaturedIcon({ name }) {
    const Icon = SPECIALTY_ICONS[name];
    return Icon ? <Icon size={24} strokeWidth={1.5} /> : null;
}

export default Destination;
