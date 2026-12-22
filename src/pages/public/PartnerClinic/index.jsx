import { useMemo } from 'react';
import { Link, Navigate, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { Building2, CloudOff } from 'lucide-react';

import { useGetClinicByIdQuery } from '../../../api/userApi.js';
import { CLINIC_CARD_IMAGES, CLINIC_IMAGES } from '../../../config/mediaUrls.js';
import { clinicCountry, clinicPath, findCountry } from '../../../config/countries.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import SectionHead from '../../../components/ds/SectionHead.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import OptionGrid from '../../../components/patterns/OptionGrid.jsx';
import { DetailHead, DetailHero } from '../../../components/patterns/DetailHero.jsx';
import DetailSkeleton from '../../../components/patterns/DetailSkeleton.jsx';
import { uniqueByName } from '../../../components/patterns/detailData.js';

const BASE = '/partner-hospitals';

/**
 * V2 clinic detail (Figma 112:9276 · tablet 112:18445 · mobile 112:18688).
 * One template for every partner clinic; only approved API data is shown and
 * empty fields are hidden (design note 112:20453). Certificates, prices,
 * videos, doctors and hotels stay hidden: they are absent from the design.
 * The API has no city field, so the "Şəhər" row and the city in the location
 * line are hidden until it exists.
 *
 * "Müraciət et" and the service rows open the inquiry modal with the
 * destination and clinic (and the chosen service) filled in.
 */
function PartnerClinic() {
    const { id, country: slug } = useParams();
    const { t } = useTranslation();
    const { currentData, isLoading, isError, error, isFetching, refetch } = useGetClinicByIdQuery(id);
    // currentData, not data: while another id loads, data still holds the previous
    // record, which would render (or canonical-redirect to) the wrong page.
    const clinic = currentData?.data;

    // A malformed id gets 400 "Yanlış Klinik ID formatı": that is not-found, not a failure.
    const failed = isError && ![400, 404].includes(error?.status);

    if (isLoading || (isFetching && !currentData)) return <DetailSkeleton />;

    if (!clinic) {
        return (
            <div className="p-detail p-detail--page wrap">
                <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.partnerHospitals'), to: BASE }, { label: '…' }]} />
                {failed ? (
                    <EmptyState
                        icon={CloudOff}
                        title={t('partnerHospitalsV2.error.title')}
                        description={t('partnerHospitalsV2.error.description')}
                        action={
                            <button type="button" className="btn btn--secondary" onClick={() => refetch()} disabled={isFetching}>
                                {t('partnerHospitalsV2.error.retry')}
                            </button>
                        }
                    />
                ) : (
                    <EmptyState
                        icon={Building2}
                        title={t('clinicDetailV2.notFound.title')}
                        description={t('clinicDetailV2.notFound.text')}
                        action={<Link to={BASE} className="btn btn--secondary">{t('nav.partnerHospitals')}</Link>}
                    />
                )}
            </div>
        );
    }

    // Old links (/clinics/:id) and a wrong country segment move to the canonical URL.
    const canonical = clinicPath(clinic);
    if (canonical !== `${slug ? `${BASE}/${slug}` : '/clinics'}/${id}`) return <Navigate to={canonical} replace />;

    return <ClinicView key={clinic.id} clinic={clinic} country={findCountry(clinicCountry(clinic))} />;
}

function ClinicView({ clinic, country }) {
    const { t, i18n } = useTranslation();
    const { openInquiry } = useInquiry();

    const name = getLocalizedText(clinic, 'name');
    const description = getLocalizedText(clinic, 'description').trim();
    const countryName = country ? t(`nav.${country.key}`) : getLocalizedText(clinic, 'location');

    const images = useMemo(() => [...new Set([
        clinic.clinicCardImage && CLINIC_CARD_IMAGES + clinic.clinicCardImage,
        ...(clinic.clinicImages || []).map((img) => CLINIC_IMAGES + img),
    ].filter(Boolean))], [clinic]);

    // eslint-disable-next-line react-hooks/exhaustive-deps -- names follow the language
    const services = useMemo(() => uniqueByName(clinic.services), [clinic, i18n.resolvedLanguage]);

    const inquire = (service) => openInquiry({ destination: country?.key, clinic: name, service });

    const crumbs = [
        { label: t('nav.home'), to: '/' },
        { label: t('nav.partnerHospitals'), to: BASE },
        ...(country ? [{ label: countryName, to: `${BASE}/${country.key}` }] : []),
        { label: name },
    ];

    return (
        <div className="p-detail p-detail--page wrap">
            <title>{`${name} | Kliniken Allianz`}</title>
            {description && <meta name="description" content={description.slice(0, 160)} />}

            <Breadcrumbs items={crumbs} />

            <DetailHead
                tag={countryName ? t('clinicDetailV2.tag', { country: countryName }) : t('clinicDetailV2.tagPlain')}
                title={name}
                location={countryName}
            />

            <DetailHero
                images={images}
                name={name}
                eyebrow={t('clinicDetailV2.about')}
                description={description}
                // City row: hidden until the API has a city field (Figma "Fact · Şəhər").
                facts={countryName ? [{ label: t('clinicDetailV2.facts.country'), value: countryName }] : []}
                onApply={() => inquire()}
                applyLabel={t('clinicDetailV2.apply')}
                whatsappLabel={t('clinicDetailV2.whatsapp')}
                note={t('clinicDetailV2.note')}
            />

            {services.length > 0 && (
                <section className="p-detail__section" aria-labelledby="pc-services">
                    <SectionHead id="pc-services" title={t('clinicDetailV2.services.title')} aside={t('clinicDetailV2.services.aside')} />
                    <OptionGrid
                        items={services}
                        onPick={(s) => inquire(s.name)}
                        allLabel={t('clinicDetailV2.services.all', { count: services.length })}
                        lessLabel={t('clinicDetailV2.services.less')}
                    />
                </section>
            )}
        </div>
    );
}

export default PartnerClinic;
