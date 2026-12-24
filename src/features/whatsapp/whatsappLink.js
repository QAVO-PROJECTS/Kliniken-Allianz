import { useEffect, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useGetAllWhatsAppTemplatesQuery } from '../../api/userApi.js';
import { getLocalizedText } from '../../i18n/getLocalizedText.js';
import { useContactDetails } from '../site/contactDetails.js';

/**
 * Ready-made WhatsApp messages (Kliniken-API.md §6, GET /WhatsAppTemplate/get-all-whatsapp-templates;
 * Figma "WhatsApp hazır mesajlar — səhifə xəritəsi" 289:71511). Every WhatsApp button of a page
 * opens the page's template: its own (country, wellness, clinic, sanatorium, blog) → `general` →
 * a chat without text. Visitors only receive published templates (none until the CMS writes them).
 */

// The page's own template: set by the page while it is open.
let current = null;
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => fn());

/**
 * A page with its own template names it here. `vars` fill its variables, e.g.
 * { klinika: 'Charité' }; {səhifə} is the page's title unless given.
 */
export function useWhatsAppTemplate(key, vars) {
    const json = JSON.stringify(vars ?? {});
    useEffect(() => {
        const entry = { key, vars: JSON.parse(json) };
        current = entry;
        emit();
        return () => {
            if (current === entry) { current = null; emit(); }
        };
    }, [key, json]);
}

// {səhifə} defaults to the page's title (the document title without the brand).
const subscribeTitle = (fn) => {
    if (typeof MutationObserver === 'undefined') return () => {};
    const observer = new MutationObserver(fn);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
};
const readTitle = () => document.title;
const BRAND = 'Kliniken Allianz';
const pageName = (title) => {
    const name = String(title ?? '').replace(/\s*[|·—–-]\s*Kliniken Allianz\s*$/, '').trim();
    return name === BRAND ? '' : name;
};

const VARIABLES = ['səhifə', 'ixtisas', 'klinika', 'sanatoriya', 'məqalə'];

/** The template text with its variables filled; a variable without a value is dropped. */
export const fillTemplate = (text, vars) => VARIABLES
    .reduce((out, name) => out.split(`{${name}}`).join(String(vars[name] ?? '').trim()), String(text ?? ''))
    .replace(/«\s*»|"\s*"|\(\s*\)/g, '')
    .replace(/\s+([,.!?;:…])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

/**
 * The wa.me link for a WhatsApp button. `override` ({ key, vars }) names the template instead
 * of the page, e.g. the inquiry form with its chosen country and specialty.
 */
export function useWhatsAppHref(override) {
    const { t, i18n } = useTranslation();
    const page = useSyncExternalStore(subscribe, () => current);
    const title = useSyncExternalStore(subscribeTitle, readTitle);
    const { whatsappNumber } = useContactDetails();
    // Read again when the tab gets focus: a site tab left open picks up a template edited in the CMS.
    const { data } = useGetAllWhatsAppTemplatesQuery(undefined, { refetchOnFocus: true });

    const base = `https://wa.me/${whatsappNumber}`;
    const context = override ?? page;
    const templates = (Array.isArray(data?.data) ? data.data : []).filter((x) => x?.status === 'Published');
    const template = (context?.key && templates.find((x) => x.key === context.key)) || templates.find((x) => x.key === 'general');
    const raw = template ? getLocalizedText(template, 'message', i18n.language) : '';
    if (!raw.trim()) return base;

    const text = fillTemplate(raw, { səhifə: pageName(title) || t('nav.home'), ...context?.vars });
    return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
