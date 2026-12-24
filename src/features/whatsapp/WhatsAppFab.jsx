import './WhatsAppFab.scss';
import { useTranslation } from 'react-i18next';
import { FaWhatsapp } from 'react-icons/fa';
import { useWhatsAppHref } from './whatsappLink.js';

/**
 * V2 fixed WhatsApp button (Figma "WhatsApp FAB", 150 × 52): bottom-right,
 * bottom-left in RTL. Opens wa.me in a new tab, with the page's ready-made message.
 */
function WhatsAppFab() {
    const { t } = useTranslation();
    const whatsapp = useWhatsAppHref();
    return (
        <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="wa-fab"
            aria-label={t('whatsapp.fabAria')}
        >
            <FaWhatsapp size={22} aria-hidden="true" />
            <span>{t('whatsapp.fab')}</span>
        </a>
    );
}

export default WhatsAppFab;
