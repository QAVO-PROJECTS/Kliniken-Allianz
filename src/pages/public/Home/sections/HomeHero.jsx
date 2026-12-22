import { Link } from '../../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import bannerImg from '../../../../assets/v2/home/hero-banner.jpg';
import { COUNTRIES } from '../../../../config/countries.js';
import { findNavItem } from '../../../../config/navigation.js';
import { SOCIAL_LINKS } from '../../../../components/layout/contactInfo.js';
import DotChip from '../../../../components/ds/DotChip.jsx';
import HeroTag from '../../../../components/ds/HeroTag.jsx';
import RouteBadge from '../../../../components/ds/RouteBadge.jsx';

const STEP_CHIPS = ['s1', 's2', 's3', 's4'];

/** Figma "Hero": H1 + country chooser, then a wide photo banner with an overlay card. */
function HomeHero() {
    const { t } = useTranslation();
    return (
        <section className="h-hero" aria-labelledby="home-title">
            <div className="wrap">
                <div className="h-hero__top">
                    <div className="h-hero__lede">
                        <HeroTag>{t('homeV2.hero.tag')}</HeroTag>
                        <h1 id="home-title" className="h-hero__title">{t('homeV2.hero.title')}</h1>
                    </div>

                    <div className="h-hero__choose">
                        <p className="h-hero__lead">{t('homeV2.hero.lead')}</p>
                        <p className="h-hero__label" id="home-choose">{t('homeV2.hero.choose')}</p>
                        <ul className="h-hero__countries" aria-labelledby="home-choose">
                            {COUNTRIES.map((c) => (
                                <li key={c.key}>
                                    <Link to={c.to} className="h-country">
                                        <span className="h-country__text">
                                            <span className="h-country__name">{t(`nav.${c.key}`)}</span>
                                            <span className="h-country__desc">{t(`homeV2.hero.${c.key}Desc`)}</span>
                                        </span>
                                        <span className="h-country__btn" aria-hidden="true">
                                            <ArrowRight className="flip-rtl" size={16} strokeWidth={1.75} />
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <a href={SOCIAL_LINKS.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--secondary btn--block h-hero__wa">
                            <FaWhatsapp size={20} aria-hidden="true" />
                            {t('homeV2.common.whatsappCta')}
                        </a>
                    </div>
                </div>

                <div className="h-hero__banner">
                    <img
                        src={bannerImg}
                        alt={t('homeV2.hero.bannerAlt')}
                        className="h-hero__img"
                        width="1328"
                        height="520"
                        fetchPriority="high"
                        decoding="async"
                    />
                    <div className="h-hero__banner-top">
                        <div className="h-hero__card">
                            <p className="h-hero__card-title">{t('homeV2.hero.cardTitle')}</p>
                            <p className="h-hero__card-body">{t('homeV2.hero.cardBody')}</p>
                        </div>
                        <RouteBadge className="h-hero__badge" />
                    </div>
                    <div className="h-hero__banner-bottom">
                        <div className="h-hero__chips">
                            {STEP_CHIPS.map((key) => (
                                <DotChip key={key}>{t(`homeV2.journey.${key}`)}</DotChip>
                            ))}
                        </div>
                        <Link to={findNavItem('partnerHospitals')?.to || '/'} className="btn btn--secondary btn--lg h-hero__partners">
                            {t('nav.partnerHospitals')}
                            <ArrowUpRight className="flip-rtl" size={18} strokeWidth={1.75} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default HomeHero;
