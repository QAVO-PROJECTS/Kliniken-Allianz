import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useGetContactInfoQuery } from '../../api/userApi.js';
import { CONTACT, SOCIAL_LINKS } from '../../components/layout/contactInfo.js';
import { localized } from '../../config/about.js';
import { getLocalizedText } from '../../i18n/getLocalizedText.js';

const digitsOf = (value) => String(value ?? '').replace(/\D/g, '');
const FALLBACK_WHATSAPP = digitsOf(SOCIAL_LINKS.whatsapp);

/** "994502164292" → "+994 50 216 42 92"; other numbers as "+<digits>". */
export const formatWhatsApp = (digits) =>
    /^994\d{9}$/.test(digits) ? `+${digits.replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5')}` : `+${digits}`;

const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/**
 * The company's contact details for the site (Kliniken-API.md §6, GET /ContactInfo/get-contact-info).
 * Every component shares the one cached request; until it answers, and when it fails, the
 * details in contactInfo.js show. With the API's details an empty address or working hours
 * stays hidden, and a social network without a link is left out.
 */
export function useContactDetails() {
    const { i18n } = useTranslation();
    const { data } = useGetContactInfoQuery();
    const info = data?.data && typeof data.data === 'object' && !Array.isArray(data.data) ? data.data : null;
    const lng = i18n.language;

    return useMemo(() => {
        if (!info) {
            return {
                phoneDisplay: CONTACT.phoneDisplay,
                phoneHref: CONTACT.phoneHref,
                email: CONTACT.email,
                address: localized(CONTACT.address, lng),
                hours: localized(CONTACT.hours, lng),
                mapEmbed: CONTACT.mapEmbed,
                whatsappNumber: FALLBACK_WHATSAPP,
                whatsappDisplay: CONTACT.phoneDisplay,
                whatsapp: SOCIAL_LINKS.whatsapp,
                social: { instagram: SOCIAL_LINKS.instagram, tiktok: SOCIAL_LINKS.tiktok, facebook: SOCIAL_LINKS.facebook },
            };
        }
        const phone = String(info.phoneNumber ?? '').trim();
        const whatsappNumber = digitsOf(info.whatsAppNumber) || FALLBACK_WHATSAPP;
        const links = Object.fromEntries((Array.isArray(info.socialLinks) ? info.socialLinks : [])
            .filter((l) => l?.url)
            .map((l) => [String(l.type).toLowerCase(), l.url]));
        return {
            phoneDisplay: phone || CONTACT.phoneDisplay,
            phoneHref: phone ? telHref(phone) : CONTACT.phoneHref,
            email: String(info.email ?? '').trim() || CONTACT.email,
            address: getLocalizedText(info, 'address', lng),
            hours: getLocalizedText(info, 'workingHours', lng),
            mapEmbed: String(info.mapUrl ?? '').trim(),
            whatsappNumber,
            whatsappDisplay: formatWhatsApp(whatsappNumber),
            whatsapp: `https://wa.me/${whatsappNumber}`,
            social: { instagram: links.instagram ?? '', tiktok: links.tiktok ?? '', facebook: links.facebook ?? '' },
        };
    }, [info, lng]);
}
