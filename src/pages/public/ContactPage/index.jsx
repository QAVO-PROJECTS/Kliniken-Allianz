import './contactPage.scss';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import { useContactDetails } from '../../../features/site/contactDetails.js';
import { usePage } from '../../../features/site/pageContent.js';
import { useWhatsAppHref } from '../../../features/whatsapp/whatsappLink.js';
import Breadcrumbs from '../../../components/ds/Breadcrumbs.jsx';
import ArrowDot from '../../../components/ds/ArrowDot.jsx';
import InquiryForm from '../../../features/inquiry/InquiryForm.jsx';
import SeoTags from '../../../features/site/SeoTags.jsx';

/**
 * V2 Contact (Figma 159:20733 · tablet 159:48377 · mobile 159:48789).
 * Head (H1 + approved intro), then two columns on desktop: contact channels
 * (Contact Item: phone, e-mail — links; address and hours only once
 * confirmed), the WhatsApp button and the map (only with an embed URL);
 * beside them the shared inquiry form inline. Stacked below 1200.
 * The form is the page's CTA, so there is no Contact Band here.
 * The heading is the CMS page "contact", the channels the API's contact details.
 */
/** Shows the Google Maps embed in the UI language (the `!1s{lang}` parts of its pb parameter). */
const mapUrl = (embed, lang) => embed.replace(/!1s[a-z]{2}(?=!2s)/g, `!1s${lang?.slice(0, 2) || 'az'}`);

function ContactPage() {
    const { t, i18n } = useTranslation();
    // "Bağla" on the success message brings back an empty form.
    const [formKey, setFormKey] = useState(0);
    const contact = useContactDetails();
    const whatsapp = useWhatsAppHref();
    const { text } = usePage('contact');

    const items = [
        { key: 'phone', icon: Phone, value: contact.phoneDisplay, href: contact.phoneHref, ltr: true },
        { key: 'email', icon: Mail, value: contact.email, href: `mailto:${contact.email}`, ltr: true },
        contact.address && { key: 'address', icon: MapPin, value: contact.address },
        contact.hours && { key: 'hours', icon: Clock, value: contact.hours, ltr: true },
    ].filter(Boolean);

    return (
        <div className="ct-v2 wrap">
            <SeoTags title={`${t('nav.contact')} | Kliniken Allianz`} description={t('contactV2.intro')} />

            <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.contact') }]} />

            <header className="ct-v2__head">
                <h1 className="ct-v2__title">{text('title', t('nav.contact'))}</h1>
                <p className="ct-v2__intro">{t('contactV2.intro')}</p>
            </header>

            <div className="ct-v2__body">
                <section className="ct-v2__info" aria-label={t('contactV2.channelsLabel')}>
                    <ul className="ct-v2__items">
                        {items.map(({ key, icon: Icon, value, href, ltr }) => {
                            const content = (
                                <>
                                    <span className="ct-v2__icon" aria-hidden="true"><Icon size={24} strokeWidth={1.5} /></span>
                                    <span className="ct-v2__text">
                                        <span className="ct-v2__label">{t(`contactV2.items.${key}`)}</span>
                                        <span className="ct-v2__value" dir={ltr ? 'ltr' : undefined}>{value}</span>
                                    </span>
                                    {href && <ArrowDot />}
                                </>
                            );
                            return (
                                <li key={key}>
                                    {href
                                        ? <a className="ct-v2__item ct-v2__item--link" href={href}>{content}</a>
                                        : <div className="ct-v2__item">{content}</div>}
                                </li>
                            );
                        })}
                    </ul>

                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp ct-v2__whatsapp">
                        <FaWhatsapp size={20} aria-hidden="true" />
                        {t('contactV2.whatsapp')}
                    </a>

                    {contact.mapEmbed && (
                        <div className="ct-v2__map">
                            <iframe
                                src={mapUrl(contact.mapEmbed, i18n.language)}
                                title={t('contactV2.mapTitle')}
                                loading="lazy"
                                allowFullScreen
                                referrerPolicy="strict-origin-when-cross-origin"
                            />
                        </div>
                    )}
                </section>

                <section className="ct-v2__form" aria-labelledby="ct-form-title">
                    <div className="ct-v2__form-head">
                        <h2 id="ct-form-title" className="ct-v2__form-title">{t('contactV2.form.title')}</h2>
                        <p className="ct-v2__form-text">{t('contactV2.form.text')}</p>
                    </div>
                    <InquiryForm key={formKey} onDone={() => setFormKey((k) => k + 1)} />
                </section>
            </div>
        </div>
    );
}

export default ContactPage;
