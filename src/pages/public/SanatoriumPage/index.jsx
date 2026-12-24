import './sanatoriumPage.scss';
import { useMemo } from 'react';
import { Link, Navigate, useParams } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { BedDouble, BedSingle, CloudOff, Crown, Hotel, Leaf } from 'lucide-react';

import { useGetAllSanatoriumQuery, useGetSanatoriumByIdQuery } from '../../../api/userApi.js';
import { SANATORIUM_CARD_IMAGES, SANATORIUM_IMAGES } from '../../../config/mediaUrls.js';
import { recordSlug, sanatoriumPath } from '../../../config/recordSlug.js';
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
import { youtubeId } from '../../../components/patterns/detailData.js';
import { useWhatsAppTemplate } from '../../../features/whatsapp/whatsappLink.js';

const LIST = '/sanatoriums';
const DESTINATION = 'azerbaijan';
const OTHERS = 4;
// Room icon by legacyKey (the three rooms of the old panel); any other room gets the standard one.
const ROOM_ICONS = { standard: BedSingle, comfort: BedDouble, vip: Crown };
// An answer without rooms[] (the old API): the three fixed room descriptions.
const LEGACY_ROOMS = [
    { key: 'standard', field: 'standardRoomDescription' },
    { key: 'comfort', field: 'comfortRoomDescription' },
    { key: 'vip', field: 'vipRoomDescription' },
];
const bySortOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);

/**
 * V2 sanatorium detail (Figma 116:10399 · tablet 116:24488 · mobile 116:25120).
 * Blocks alternate narrow / wide: gallery + "Sanatoriya haqqında" → Rooms →
 * Treatment services → Video → Other sanatoriums. Rooms and Video are
 * conditional; unapproved data (prices, packages) is never shown.
 * Every "Müraciət et" opens the inquiry with destination = Azerbaijan and the
 * sanatorium filled in (plus the room or service when chosen there).
 *
 * Rooms: rooms[] in their order, any number. Treatment services: the design's
 * accordion when a service has a description; while none has one (the data
 * moved from the old API), a grid of option rows, as before.
 * Location line "Şəhər · Azərbaycan" and the "Şəhər" fact appear when the city is set.
 */
function SanatoriumPage() {
    const { id } = useParams();
    const { t } = useTranslation();
    const { currentData, isLoading, isError, error, isFetching, refetch } = useGetSanatoriumByIdQuery(id);
    // currentData, not data: while another id loads, data still holds the previous
    // record, which would render (or canonical-redirect to) the wrong page.
    const sanatorium = currentData?.data;
    // 404 "Sanatoriya tapılmadı!" (also a draft, for a visitor): not-found, not a failure.
    const failed = isError && ![400, 404].includes(error?.status);

    if (isLoading || (isFetching && !currentData)) return <DetailSkeleton />;

    if (!sanatorium) {
        return (
            <div className="p-detail p-detail--page wrap">
                <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('sanatoriumsV2.title'), to: LIST }, { label: '…' }]} />
                {failed ? (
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

    // Links by id (or by another language's slug) move to the canonical /sanatoriums/{slug}.
    if (id !== recordSlug(sanatorium)) return <Navigate to={sanatoriumPath(sanatorium)} replace />;

    return <SanatoriumView key={sanatorium.id} sanatorium={sanatorium} />;
}

function SanatoriumView({ sanatorium }) {
    const { t, i18n } = useTranslation();
    const { openInquiry } = useInquiry();
    // "Digər sanatoriyalar": the API leaves this one out and sends at most four.
    const { data: othersData } = useGetAllSanatoriumQuery({ excludeId: sanatorium.id, pageSize: OTHERS });

    const name = getLocalizedText(sanatorium, 'name').trim();
    const description = getLocalizedText(sanatorium, 'description').trim();
    useWhatsAppTemplate('sanatorium', { sanatoriya: name });
    const country = getLocalizedText(sanatorium, 'location').trim() || t('nav.azerbaijan');
    const city = getLocalizedText(sanatorium, 'city').trim();

    /* eslint-disable react-hooks/exhaustive-deps -- texts follow the language */
    // The main photo, then galleryItems[] in their order, each with its alt text
    // (older answers have only images[]: names, no alt).
    const photos = useMemo(() => {
        const gallery = Array.isArray(sanatorium.galleryItems) && sanatorium.galleryItems.length
            ? [...sanatorium.galleryItems].sort(bySortOrder).map((g) => ({ src: SANATORIUM_IMAGES + g.name, alt: getLocalizedText(g, 'alt') }))
            : (sanatorium.images || []).map((img) => ({ src: SANATORIUM_IMAGES + img, alt: '' }));
        return [
            ...(sanatorium.sanatoriumCardImage
                ? [{ src: SANATORIUM_CARD_IMAGES + sanatorium.sanatoriumCardImage, alt: getLocalizedText(sanatorium, 'cardImageAlt') }]
                : []),
            ...gallery,
        ].filter((photo, i, all) => all.findIndex((x) => x.src === photo.src) === i);
    }, [sanatorium, i18n.resolvedLanguage]);
    // One entry per visible name, in the admin's order.
    const services = useMemo(() => {
        const seen = new Set();
        return [...(sanatorium.services || [])].sort(bySortOrder)
            .map((s) => ({ id: s.id, name: getLocalizedText(s, 'name').trim(), text: getLocalizedText(s, 'description').trim() }))
            .filter((s) => {
                const key = s.name.toLocaleLowerCase();
                if (!s.name || seen.has(key)) return false;
                seen.add(key);
                return true;
            });
    }, [sanatorium, i18n.resolvedLanguage]);
    const rooms = useMemo(() => (Array.isArray(sanatorium.rooms)
        ? [...sanatorium.rooms].sort(bySortOrder).map((r) => ({
            id: r.id,
            name: getLocalizedText(r, 'name').trim(),
            text: getLocalizedText(r, 'description').trim(),
            icon: ROOM_ICONS[r.legacyKey] ?? BedSingle,
        })).filter((r) => r.name)
        : LEGACY_ROOMS.map((r) => ({
            id: r.key,
            name: t(`sanatoriumDetailV2.rooms.${r.key}`),
            text: getLocalizedText(sanatorium, r.field).trim(),
            icon: ROOM_ICONS[r.key],
        })).filter((r) => r.text)), [sanatorium, i18n.resolvedLanguage]);
    /* eslint-enable react-hooks/exhaustive-deps */
    const describedServices = services.some((s) => s.text);
    const videos = [...new Set((sanatorium.videos || []).map(youtubeId).filter(Boolean))];
    const others = (othersData?.data || []).filter((s) => s.id !== sanatorium.id).slice(0, OTHERS);

    // Rooms and treatments are not inquiry fields in the API: they stay a "Xidmət: …" line.
    const inquire = (service) => openInquiry({ destination: DESTINATION, sanatorium: name, sanatoriumId: sanatorium.id, service });
    const applyAction = (label) => (
        <button type="button" className="p-soft-action" onClick={() => inquire(label)}>
            {t('clinicDetailV2.apply')}
        </button>
    );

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

            <DetailHead tag={t('sanatoriumDetailV2.tag', { country })} title={name} location={[city, country].filter(Boolean).join(' · ')} />

            <DetailHero
                images={photos.map((photo) => photo.src)}
                alts={photos.map((photo) => photo.alt)}
                name={name}
                eyebrow={t('sanatoriumDetailV2.about')}
                description={description}
                facts={[
                    { label: t('clinicDetailV2.facts.country'), value: country },
                    ...(city ? [{ label: t('clinicDetailV2.facts.city'), value: city }] : []),
                ]}
                onApply={() => inquire()}
                applyLabel={t('clinicDetailV2.apply')}
                whatsappLabel={t('clinicDetailV2.whatsapp')}
                note={t('sanatoriumDetailV2.note')}
            />

            {rooms.length > 0 && (
                <section className="sd-v2__split" aria-labelledby="sd-rooms">
                    <SplitIntro id="sd-rooms" eyebrow={t('sanatoriumDetailV2.rooms.eyebrow')} title={t('sanatoriumDetailV2.rooms.title')} aside={t('sanatoriumDetailV2.rooms.aside')} />
                    <Accordion
                        defaultOpen={[rooms[0].id]}
                        items={rooms.map((r) => ({
                            id: r.id,
                            title: r.name,
                            icon: r.icon,
                            content: (
                                <>
                                    {r.text && <p>{r.text}</p>}
                                    {applyAction(r.name)}
                                </>
                            ),
                        }))}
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
                    {describedServices ? (
                        <Accordion
                            defaultOpen={[services[0].id]}
                            items={services.map((s) => ({
                                id: s.id,
                                title: s.name,
                                icon: Leaf,
                                content: (
                                    <>
                                        {s.text && <p>{s.text}</p>}
                                        {applyAction(s.name)}
                                    </>
                                ),
                            }))}
                        />
                    ) : (
                        <OptionGrid
                            items={services}
                            columns={2}
                            onPick={(s) => inquire(s.name)}
                            allLabel={t('clinicDetailV2.services.all', { count: services.length })}
                            lessLabel={t('clinicDetailV2.services.less')}
                        />
                    )}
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
                                    to={sanatoriumPath(s)}
                                    name={getLocalizedText(s, 'name').trim()}
                                    city={getLocalizedText(s, 'city').trim()}
                                    country={getLocalizedText(s, 'location').trim() || t('nav.azerbaijan')}
                                    image={s.sanatoriumCardImage && SANATORIUM_CARD_IMAGES + s.sanatoriumCardImage}
                                    imageAlt={getLocalizedText(s, 'cardImageAlt')}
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
