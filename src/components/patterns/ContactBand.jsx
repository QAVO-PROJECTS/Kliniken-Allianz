import './patterns.scss';
import { useTranslation } from 'react-i18next';
import { Mail, Phone } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import photo from '../../assets/v2/home/contact-band.jpg';
import { useInquiry } from '../../features/inquiry/inquiryContext.js';
import { useContactDetails } from '../../features/site/contactDetails.js';
import { useWhatsAppHref } from '../../features/whatsapp/whatsappLink.js';
import ArrowDot from '../ds/ArrowDot.jsx';
import DotChip from '../ds/DotChip.jsx';
import HeroTag from '../ds/HeroTag.jsx';
import RichText from '../ds/RichText.jsx';
import RouteBadge from '../ds/RouteBadge.jsx';

/**
 * Figma "Contact Band" (Əlaqə bloku): navy band with the WhatsApp / inquiry
 * actions and direct contacts, plus a photo. Shared by most public pages.
 * `copy` is the i18n prefix of the tag / title / lead, which change per page;
 * the buttons and contact labels always come from homeV2.contactBand.
 */
function ContactBand({ id = 'contact-band', copy = 'homeV2.contactBand' }) {
    const { t } = useTranslation();
    const { openInquiry } = useInquiry();
    const contact = useContactDetails();
    const whatsapp = useWhatsAppHref();
    return (
        <section className="v2-section v2-section--last" aria-labelledby={`${id}-title`}>
            <div className="wrap">
                <div className="p-contact-band">
                    <span className="p-contact-band__glow" aria-hidden="true" />
                    <div className="p-contact-band__content">
                        <div className="p-contact-band__top">
                            <HeroTag tone="dark">{t(`${copy}.tag`)}</HeroTag>
                            <h2 id={`${id}-title`} className="p-contact-band__title">
                                <RichText i18nKey={`${copy}.title`} />
                            </h2>
                            <p className="p-contact-band__lead">{t(`${copy}.lead`)}</p>
                        </div>

                        <div className="p-contact-band__actions">
                            <button type="button" className="btn btn--light p-contact-band__send" onClick={() => openInquiry()}>
                                {t('homeV2.contactBand.send')}
                                <ArrowDot direction="up-right" />
                            </button>
                            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp">
                                <FaWhatsapp size={20} aria-hidden="true" />
                                {t('homeV2.common.whatsappCta')}
                            </a>
                        </div>

                        <ul className="p-contact-band__contacts">
                            <li>
                                <a href={contact.phoneHref}>
                                    <span className="p-contact-band__icon" aria-hidden="true"><Phone size={20} strokeWidth={1.75} /></span>
                                    <span>
                                        <span className="p-contact-band__label">{t('homeV2.contactBand.call')}</span>
                                        <span className="p-contact-band__value" dir="ltr">{contact.phoneDisplay}</span>
                                    </span>
                                </a>
                            </li>
                            <li>
                                <a href={`mailto:${contact.email}`}>
                                    <span className="p-contact-band__icon" aria-hidden="true"><Mail size={20} strokeWidth={1.75} /></span>
                                    <span>
                                        <span className="p-contact-band__label">{t('homeV2.contactBand.email')}</span>
                                        <span className="p-contact-band__value p-contact-band__value--email">{contact.email}</span>
                                    </span>
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div className="p-contact-band__visual">
                        <img src={photo} alt={t('homeV2.contactBand.photoAlt')} width="500" height="535" loading="lazy" decoding="async" />
                        <RouteBadge className="p-contact-band__badge" />
                        <div className="p-contact-band__chips">
                            <DotChip>{t('nav.germany')}</DotChip>
                            <DotChip>{t('nav.turkey')}</DotChip>
                            <DotChip>{t('nav.azerbaijan')}</DotChip>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default ContactBand;
