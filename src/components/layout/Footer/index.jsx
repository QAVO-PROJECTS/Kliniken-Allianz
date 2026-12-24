import './index.scss';
import { Link } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { Mail, Phone } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import logo from '../../../assets/Logo.png';
import { FOOTER_COLUMNS, LEGAL_LINKS, findNavItem } from '../../../config/navigation.js';
import { useContactDetails } from '../../../features/site/contactDetails.js';
import { useWhatsAppHref } from '../../../features/whatsapp/whatsappLink.js';
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from '../../ds/SocialIcons.jsx';

/** V2 site footer (Figma "Footer"): brand column, two menu columns, contacts, legal row. */
function Footer() {
    const { t } = useTranslation();
    const contact = useContactDetails();
    const whatsapp = useWhatsAppHref();
    const year = new Date().getFullYear();
    // A network without a link in the contact details is left out.
    const socials = [
        { href: whatsapp, label: 'WhatsApp', Icon: WhatsAppIcon },
        { href: contact.social.instagram, label: 'Instagram', Icon: InstagramIcon },
        { href: contact.social.tiktok, label: 'TikTok', Icon: TikTokIcon },
        { href: contact.social.facebook, label: 'Facebook', Icon: FacebookIcon },
    ].filter((s) => s.href);

    return (
        <footer className="site-footer">
            <div className="site-footer__inner">
                <div className="site-footer__grid">
                    <div className="site-footer__brand">
                        <Link to="/" className="site-footer__logo" aria-label="Kliniken Allianz">
                            <img src={logo} alt="Kliniken Allianz" width="118" height="40" loading="lazy" decoding="async" />
                        </Link>
                        <p className="site-footer__tagline">{t('footer.tagline')}</p>
                        <ul className="site-footer__social" aria-label={t('footer.social')}>
                            {socials.map(({ href, label, Icon }) => (
                                <li key={label}>
                                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                                        <Icon size={22} />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {FOOTER_COLUMNS.map((col) => (
                        <nav key={col.key} className="site-footer__col" aria-labelledby={`footer-${col.key}`}>
                            <h2 id={`footer-${col.key}`} className="site-footer__heading">{t(`footer.${col.key}`)}</h2>
                            <ul className="site-footer__links">
                                {col.items.map((key) => (
                                    <li key={key}>
                                        <Link to={findNavItem(key)?.to || '/'}>{t(`nav.${key}`)}</Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}

                    <div className="site-footer__col">
                        <h2 className="site-footer__heading">{t('footer.contact')}</h2>
                        <ul className="site-footer__contacts">
                            <li>
                                <a href={contact.phoneHref}>
                                    <Phone size={18} strokeWidth={1.75} aria-hidden="true" />
                                    <span dir="ltr">{contact.phoneDisplay}</span>
                                </a>
                            </li>
                            <li>
                                <a href={`mailto:${contact.email}`}>
                                    <Mail size={18} strokeWidth={1.75} aria-hidden="true" />
                                    <span className="site-footer__email">{contact.email}</span>
                                </a>
                            </li>
                            <li>
                                <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                                    <FaWhatsapp size={18} aria-hidden="true" />
                                    <span>{t('footer.whatsapp', { phone: contact.whatsappDisplay })}</span>
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="site-footer__bottom">
                    <p>{t('footer.rights', { year })}</p>
                    <ul className="site-footer__legal" aria-label={t('footer.legal')}>
                        {LEGAL_LINKS.map((link) => (
                            <li key={link.key}>
                                <Link to={link.to}>{t(`footer.${link.key}`)}</Link>
                            </li>
                        ))}
                    </ul>
                    {/* V2: the agency credit is not in the Figma footer.
                    <p>
                        {t('footer.createdBy')}{' '}
                        <a href="https://buyontech.net/" target="_blank" rel="noopener noreferrer">BuyonTech</a>
                    </p>
                    */}
                </div>
            </div>
        </footer>
    );
}

export default Footer;
