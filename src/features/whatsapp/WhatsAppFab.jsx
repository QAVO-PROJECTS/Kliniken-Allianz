import './WhatsAppFab.scss';
import { useTranslation } from 'react-i18next';
import { FaWhatsapp } from 'react-icons/fa';
import { SOCIAL_LINKS } from '../../components/layout/contactInfo.js';

/**
 * V2 fixed WhatsApp button (Figma "WhatsApp FAB", 150 × 52): bottom-right,
 * bottom-left in RTL. Opens wa.me in a new tab.
 */
function WhatsAppFab() {
    const { t } = useTranslation();
    return (
        <a
            href={SOCIAL_LINKS.whatsapp}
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
