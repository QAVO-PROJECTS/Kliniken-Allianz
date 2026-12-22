import './sanatoriumPage.scss';
import { useMemo } from 'react';
import { Link, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { BedDouble, BedSingle, CloudOff, Crown, Hotel } from 'lucide-react';

import { useGetAllSanatoriumQuery, useGetSanatoriumByIdQuery } from '../../../api/userApi.js';
import { SANATORIUM_CARD_IMAGES, SANATORIUM_IMAGES } from '../../../config/mediaUrls.js';
import { getLocalizedText } from '../../../i18n/getLocalizedText.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import SectionHead from '../../../components/ds/SectionHead.jsx';
import ArrowDot from '../../../components/ds/ArrowDot.jsx';
import EmptyState from '../../../components/patterns/EmptyState.jsx';
import HospitalCard from '../../../components/patterns/HospitalCard.jsx';
import Accordion from '../../../components/patterns/Accordion.jsx';
import OptionGrid from '../../../components/patterns/OptionGrid.jsx';
import VideoFrame from '../../../components/patterns/VideoFrame.jsx';
import { DetailHead, DetailHero } from '../../../components/patterns/DetailHero.jsx';
import DetailSkeleton from '../../../components/patterns/DetailSkeleton.jsx';
import { uniqueByName, youtubeId } from '../../../components/patterns/detailData.js';

const LIST = '/sanatoriums';
const DESTINATION = 'azerbaijan';
const OTHERS = 4;
const ROOMS = [
    { key: 'standard', field: 'standardRoomDescription', icon: BedSingle },
    { key: 'comfort', field: 'comfortRoomDescription', icon: BedDouble },
    { key: 'vip', field: 'vipRoomDescription', icon: Crown },
];

/**
 * V2 sanatorium detail (Figma 116:10399 · tablet 116:24488 · mobile 116:25120).
 * Blocks alternate narrow / wide: gallery + "Sanatoriya haqqında" → Rooms →
 * Treatment services → Video → Other sanatoriums. Rooms and Video are
 * conditional; unapproved data (prices, packages) is never shown.
 * Every "Müraciət et" opens the inquiry with destination = Azerbaijan and the
 * sanatorium filled in (plus the room type or service when chosen there).
 *
 * The API has no service descriptions, so the design's service accordion is
 * a grid of option rows (each opens the inquiry with that service).
 */
function SanatoriumPage() {
    const { id } = useParams();
    const { t } = useTranslation();
    const { currentData, isLoading, isError, isFetching, refetch } = useGetSanatoriumByIdQuery(id);
    // currentData, not data: while another id loads, data still holds the previous
    // record, which would render (or canonical-redirect to) the wrong page.
    const sanatorium = currentData?.data;

    if (isLoading || (isFetching && !currentData)) return <DetailSkeleton />;

    if (!sanatorium) {
        return (
            <div className="p-detail p-detail--page wrap">
                <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('sanatoriumsV2.title'), to: LIST }, { label: '…' }]} />
                {isError ? (
                    <EmptyState
                        icon={CloudOff}
                        title={t('partnerHospitalsV2.error.title')}
                        description={t('partnerHospitalsV2.error.description')}
                        action={(
                            <button type="button" className="btn btn--secondary" onClick={() => refetch()} disabled={isFetching}>
                                {t('partnerHospitalsV2.error.retry')}
                            </button>
                        )}
                    />
                ) : (
                    <EmptyState
                        icon={Hotel}
                        title={t('sanatoriumDetailV2.notFound.title')}
                        description={t('sanatoriumDetailV2.notFound.text')}
                        action={<Link to={LIST} className="btn btn--secondary">{t('sanatoriumsV2.all')}</Link>}
                    />
                )}
            </div>
        );
    }

    return <SanatoriumView key={sanatorium.id} sanatorium={sanatorium} />;
}

function SanatoriumView({ sanatorium }) {
    const { t, i18n } = useTranslation();
    const { openInquiry } = useInquiry();
    const { data: allData } = useGetAllSanatoriumQuery();

    const name = getLocalizedText(sanatorium, 'name').trim();
    const description = getLocalizedText(sanatorium, 'description').trim();
    const country = getLocalizedText(sanatorium, 'location').trim() || t('nav.azerbaijan');

    const images = useMemo(() => [...new Set([
        sanatorium.sanatoriumCardImage && SANATORIUM_CARD_IMAGES + sanatorium.sanatoriumCardImage,
        ...(sanatorium.images || []).map((img) => SANATORIUM_IMAGES + img),
    ].filter(Boolean))], [sanatorium]);

    /* eslint-disable react-hooks/exhaustive-deps -- texts follow the language */
    const services = useMemo(() => uniqueByName(sanatorium.services), [sanatorium, i18n.resolvedLanguage]);
    const rooms = useMemo(
        () => ROOMS.map((r) => ({ ...r, text: getLocalizedText(sanatorium, r.field).trim() })).filter((r) => r.text),
        [sanatorium, i18n.resolvedLanguage]
    );
    /* eslint-enable react-hooks/exhaustive-deps */
    const videos = [...new Set((sanatorium.videos || []).map(youtubeId).filter(Boolean))];
    const others = (allData?.data || []).filter((s) => s.id !== sanatorium.id).slice(0, OTHERS);

    const inquire = (service) => openInquiry({ destination: DESTINATION, sanatorium: name, service });

    return (
        <div className="p-detail p-detail--page sd-v2 wrap">
            <title>{`${name} | Kliniken Allianz`}</title>
            {description && <meta name="description" content={description.slice(0, 160)} />}

            <Breadcrumbs
                items={[
                    { label: t('nav.home'), to: '/' },
                    { label: t('nav.partnerHospitals'), to: '/partner-hospitals' },
                    { label: t('sanatoriumsV2.title'), to: LIST },
                    { label: name },
                ]}
            />

            <DetailHead tag={t('sanatoriumDetailV2.tag', { country })} title={name} location={country} />

            <DetailHero
                images={images}
                name={name}
                eyebrow={t('sanatoriumDetailV2.about')}
                description={description}
                // City row: hidden until the API has a city field (Figma "Fact · Şəhər").
                facts={[{ label: t('clinicDetailV2.facts.country'), value: country }]}
                onApply={() => inquire()}
                applyLabel={t('clinicDetailV2.apply')}
                whatsappLabel={t('clinicDetailV2.whatsapp')}
                note={t('sanatoriumDetailV2.note')}
            />

            {rooms.length > 0 && (
                <section className="sd-v2__split" aria-labelledby="sd-rooms">
                    <SplitIntro id="sd-rooms" eyebrow={t('sanatoriumDetailV2.rooms.eyebrow')} title={t('sanatoriumDetailV2.rooms.title')} aside={t('sanatoriumDetailV2.rooms.aside')} />
                    <Accordion
                        defaultOpen={[rooms[0].key]}
                        items={rooms.map((r) => {
                            const label = t(`sanatoriumDetailV2.rooms.${r.key}`);
                            return {
                                id: r.key,
                                title: label,
                                icon: r.icon,
                                content: (
                                    <>
                                        <p>{r.text}</p>
                                        <button type="button" className="p-soft-action" onClick={() => inquire(label)}>
                                            {t('clinicDetailV2.apply')}
                                        </button>
                                    </>
                                ),
                            };
                        })}
                    />
                </section>
            )}

            {services.length > 0 && (
                <section className="sd-v2__split sd-v2__split--reverse" aria-labelledby="sd-services">
                    <SplitIntro
                        id="sd-services"
                        eyebrow={t('sanatoriumDetailV2.services.eyebrow')}
                        title={t('sanatoriumDetailV2.services.title')}
                        aside={t('sanatoriumDetailV2.services.aside')}
                        action={(
                            <button type="button" className="btn btn--secondary sd-v2__intro-cta" onClick={() => inquire()}>
                                {t('clinicDetailV2.apply')}
                                <ArrowDot />
                            </button>
                        )}
                    />
                    <OptionGrid
                        items={services}
                        columns={2}
                        onPick={(s) => inquire(s.name)}
                        allLabel={t('clinicDetailV2.services.all', { count: services.length })}
                        lessLabel={t('clinicDetailV2.services.less')}
                    />
                </section>
            )}

            {videos.length > 0 && (
                <section className="sd-v2__split" aria-labelledby="sd-video">
                    <SplitIntro id="sd-video" eyebrow={t('sanatoriumDetailV2.video')} />
                    <div className="sd-v2__videos">
                        {videos.map((v, i) => (
                            <VideoFrame key={v} id={v} title={videos.length > 1 ? `${name} — ${i + 1}` : name} />
                        ))}
                    </div>
                </section>
            )}

            {others.length > 0 && (
                <section className="p-detail__section" aria-labelledby="sd-others">
                    <SectionHead
                        id="sd-others"
                        title={t('sanatoriumDetailV2.others.title')}
                        aside={t('sanatoriumDetailV2.others.aside')}
                        action={(
                            <Link to={LIST} className="btn btn--secondary sd-v2__intro-cta">
                                {t('sanatoriumsV2.all')}
                                <ArrowDot />
                            </Link>
                        )}
                    />
                    <ul className="sd-v2__others">
                        {others.map((s) => (
                            <li key={s.id}>
                                <HospitalCard
                                    variant="list"
                                    ratio="4 / 3"
                                    to={`${LIST}/${s.id}`}
                                    name={getLocalizedText(s, 'name').trim()}
                                    country={getLocalizedText(s, 'location').trim() || t('nav.azerbaijan')}
                                    image={s.sanatoriumCardImage && SANATORIUM_CARD_IMAGES + s.sanatoriumCardImage}
                                />
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

/** Narrow column of a split block: eyebrow, H2, aside and an optional action. */
function SplitIntro({ id, eyebrow, title, aside, action }) {
    return (
        <div className="sd-v2__intro">
            {title ? (
                <>
                    <p className="sd-v2__eyebrow">{eyebrow}</p>
                    <h2 id={id} className="sd-v2__title">{title}</h2>
                </>
            ) : (
                <h2 id={id} className="sd-v2__eyebrow">{eyebrow}</h2>
            )}
            {aside && <p className="sd-v2__aside">{aside}</p>}
            {action}
        </div>
    );
}

export default SanatoriumPage;
