import './processPage.scss';
import { useLocation } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';

import { findProcess } from '../../../config/processes.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import HeroTag from '../../../components/ds/HeroTag.jsx';
import Media from '../../../components/ds/Media.jsx';
import ProcessJourney from '../../../components/patterns/ProcessJourney.jsx';
import NotFound from '../NotFound/index.jsx';
import SeoTags from '../../../features/site/SeoTags.jsx';

/**
 * V2 treatment process page (Figma "Prosess şablonu"): Azerbaijan 124:11973,
 * Germany 126:13786, Turkey 128:30905; tablet / mobile 125:25192 · 126:28032 ·
 * 128:31214 / 125:25883 · 126:28612 · 128:31469.
 * Breadcrumbs, hero tag + H1 + intro, the hero photo, then the journey.
 * "Müraciət et" opens the inquiry with the destination, this service and the
 * chosen step filled in.
 *
 * The step detail modal (130:15600) repeats the panel plus duration and
 * required documents, none of which are approved yet; it is left out until
 * that content exists.
 */
function ProcessPage() {
    const { pathname } = useLocation();
    const { t } = useTranslation();
    const { openInquiry } = useInquiry();
    const process = findProcess(pathname.replace(/\/+$/, '').split('/').pop());
    if (!process) return <NotFound />;

    const title = t(`servicesV2.cards.${process.key}.title`);
    const steps = process.steps.map((key) => ({
        key,
        title: t(`processV2.steps.${key}`),
        text: t(`processV2.explanations.${process.key}.${key}`, { defaultValue: '' }),
        image: process.stepImage,
    }));

    const apply = (step, n) => openInquiry({
        destination: process.key,
        service: title,
        // The API takes the process slug here (not the country key); the step stays an "Addım: …" line.
        processId: process.slug,
        step: step ? t('processV2.stepLabel', { n: String(n).padStart(2, '0'), title: step.title }) : undefined,
    });

    return (
        <div className="pr-v2 wrap">
            <SeoTags title={`${title} | Kliniken Allianz`} />

            <Breadcrumbs
                items={[
                    { label: t('nav.home'), to: '/' },
                    { label: t('nav.services'), to: '/services' },
                    { label: title },
                ]}
            />

            <header className="pr-v2__head">
                <div className="pr-v2__title-block">
                    <HeroTag>{t('processV2.tag')}</HeroTag>
                    <h1 className="pr-v2__title">{title}</h1>
                </div>
                <p className="pr-v2__intro">{t(`processV2.intro.${process.key}`)}</p>
            </header>

            <Media className="pr-v2__hero" src={process.country.wide} ratio="1328 / 440" priority />

            <section aria-labelledby="pr-steps">
                <div className="pr-v2__steps-head">
                    <p className="pr-v2__eyebrow">{t('processV2.stepRange', { last: String(steps.length).padStart(2, '0') })}</p>
                    <h2 id="pr-steps" className="pr-v2__steps-title">{t('processV2.title')}</h2>
                </div>
                <ProcessJourney steps={steps} label={t('processV2.title')} onApply={apply} />
            </section>
        </div>
    );
}

export default ProcessPage;
