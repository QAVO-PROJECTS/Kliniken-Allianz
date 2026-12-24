import { useState } from 'react';
import { Link } from '../../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';

import { CLINIC_CARD_IMAGES } from '../../../../config/mediaUrls.js';
import { clinicPath } from '../../../../config/countries.js';
import { CLINIC_PREVIEW, useClinicCountries } from '../../../../features/clinics/useClinicCountries.js';
import { findNavItem } from '../../../../config/navigation.js';
import { getLocalizedText } from '../../../../i18n/getLocalizedText.js';
import HospitalCard from '../../../../components/patterns/HospitalCard.jsx';
import RichText from '../../../../components/ds/RichText.jsx';
import SectionHead from '../../../../components/ds/SectionHead.jsx';

const PER_TAB = CLINIC_PREVIEW;

/**
 * Figma "Tərəfdaş xəstəxanalar": country tabs + three hospital cards.
 * Only countries that have clinics get a tab (the design note asks to hide
 * the Turkey tab until its list exists). Each country is one request
 * (countryId + pageSize=3), not the whole clinic list.
 */
function HomeHospitals() {
    const { t } = useTranslation();
    const { lists, withClinics, isLoading } = useClinicCountries();

    // Tabs appear together once every country has answered (no jumping tabs).
    const tabs = isLoading ? [] : withClinics;
    const [chosen, setChosen] = useState(null);
    const active = tabs.find((c) => c.key === chosen) ?? tabs[0];
    const clinics = active ? lists[active.key].slice(0, PER_TAB) : [];

    if (!isLoading && !tabs.length) return null;

    const onKey = (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const rtl = document.documentElement.dir === 'rtl';
        const step = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
        const i = tabs.indexOf(active);
        const next = tabs[(i + step + tabs.length) % tabs.length];
        setChosen(next.key);
        document.getElementById(`hosp-tab-${next.key}`)?.focus();
    };

    return (
        <section id="hospitals" className="v2-section h-hospitals" aria-labelledby="home-hospitals-title">
            <div className="wrap">
                <SectionHead
                    id="home-hospitals-title"
                    title={<RichText i18nKey="homeV2.hospitals.title" />}
                    aside={t('homeV2.hospitals.aside')}
                />

                <div className="h-hospitals__controls">
                    <div className="ds-tabs" role="tablist" aria-label={t('homeV2.hospitals.tabs')} onKeyDown={onKey}>
                        {tabs.map((c) => (
                            <button
                                key={c.key}
                                id={`hosp-tab-${c.key}`}
                                type="button"
                                role="tab"
                                aria-selected={c === active}
                                aria-controls="hosp-panel"
                                tabIndex={c === active ? 0 : -1}
                                className="ds-tabs__tab"
                                onClick={() => setChosen(c.key)}
                            >
                                {t(`nav.${c.key}`)}
                            </button>
                        ))}
                    </div>
                    <Link to={findNavItem('partnerHospitals')?.to || '/'} className="ds-link">
                        {t('homeV2.common.viewAll')}
                        <ArrowRight className="flip-rtl" size={16} strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                </div>

                <ul
                    id="hosp-panel"
                    className="h-hospitals__grid"
                    role="tabpanel"
                    aria-labelledby={active ? `hosp-tab-${active.key}` : undefined}
                    aria-busy={isLoading}
                >
                    {isLoading
                        ? Array.from({ length: PER_TAB }, (_, i) => <li key={i} className="h-skeleton" aria-hidden="true" />)
                        : clinics.map((clinic) => (
                            <li key={clinic.id}>
                                <HospitalCard
                                    to={clinicPath(clinic)}
                                    name={getLocalizedText(clinic, 'name').trim()}
                                    city={getLocalizedText(clinic, 'city').trim()}
                                    country={t(`nav.${active.key}`)}
                                    image={clinic.clinicCardImage && CLINIC_CARD_IMAGES + clinic.clinicCardImage}
                                    imageAlt={getLocalizedText(clinic, 'cardImageAlt').trim()}
                                />
                            </li>
                        ))}
                </ul>
            </div>
        </section>
    );
}

export default HomeHospitals;
