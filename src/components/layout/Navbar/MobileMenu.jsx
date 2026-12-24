import { useEffect, useRef, useState } from 'react';
import { Link } from '../../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ChevronDown, X } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

import logo from '../../../assets/Logo.png';
import { NAV_ITEMS, isNavItemActive, navCurrent } from '../../../config/navigation.js';
import { orderCountries, useCountryOrder } from '../../../features/site/countryOrder.js';
import { useInquiry } from '../../../features/inquiry/inquiryContext.js';
import { useWhatsAppHref } from '../../../features/whatsapp/whatsappLink.js';
import LangSwitch from './LangSwitch.jsx';

/**
 * V2 menu for < 1200px: a full-screen sheet on mobile and a 420px drawer with
 * a backdrop on tablet (the layout switch is pure CSS). Accordions for the
 * items that have children; Escape, the close button and the backdrop close it.
 */
function MobileMenu({ open, onClose, pathname }) {
    const { t } = useTranslation();
    const whatsapp = useWhatsAppHref();
    const { openInquiry } = useInquiry();
    const countryOrder = useCountryOrder();
    const closeRef = useRef(null);
    const menuRef = useRef(null);
    // Open accordion: null = default (the current section's), undefined = all
    // closed by the user, a key = that item.
    const [expanded, setExpanded] = useState(null);

    // While open: scroll lock, initial focus, Escape closes, Tab stays inside the
    // menu (aria-modal), and growing to the desktop layout (>= 1200px, where the
    // menu is hidden) closes it so no backdrop or scroll lock is left behind.
    useEffect(() => {
        if (!open) return undefined;
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();
        const onKey = (e) => {
            if (e.key === 'Escape') { onClose(true); return; }
            if (e.key !== 'Tab' || !menuRef.current) return;
            const focusable = [...menuRef.current.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
                .filter((el) => el.offsetParent !== null);
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const inside = menuRef.current.contains(document.activeElement);
            if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
        };
        const desktop = window.matchMedia('(min-width: 1200px)');
        const onDesktop = (e) => { if (e.matches) onClose(); };
        document.addEventListener('keydown', onKey);
        desktop.addEventListener('change', onDesktop);
        return () => {
            document.body.style.overflow = overflow;
            document.removeEventListener('keydown', onKey);
            desktop.removeEventListener('change', onDesktop);
        };
    }, [open, onClose]);

    const activeParent = NAV_ITEMS.find((item) => item.children && isNavItemActive(item, pathname))?.key ?? null;
    const openKey = expanded === undefined ? null : (expanded ?? activeParent);

    return (
        <>
            <div className={`nb-menu-backdrop${open ? ' is-open' : ''}`} onClick={() => onClose()} aria-hidden="true" />
            <div
                ref={menuRef}
                id="nb-menu"
                className={`nb-menu${open ? ' is-open' : ''}`}
                role="dialog"
                aria-modal="true"
                aria-label={t('nav.menu')}
                aria-hidden={!open}
                inert={!open}
            >
                <div className="nb-menu__top">
                    <Link to="/" className="nb-logo" onClick={() => onClose()} aria-label="Kliniken Allianz">
                        <img src={logo} alt="Kliniken Allianz" width="118" height="40" />
                    </Link>
                    <button ref={closeRef} type="button" className="nb-round-btn" onClick={() => onClose(true)} aria-label={t('nav.closeMenu')}>
                        <X size={18} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                </div>

                <div className="nb-menu__body">
                    <nav aria-label={t('nav.mainNav')}>
                        <ul className="nb-menu__list">
                            {NAV_ITEMS.map((item) => {
                                const active = isNavItemActive(item, pathname);
                                if (!item.children) {
                                    return (
                                        <li key={item.key}>
                                            <Link
                                                to={item.to}
                                                className={`nb-menu__item${active ? ' is-active' : ''}`}
                                                aria-current={navCurrent(item, pathname)}
                                                onClick={() => onClose()}
                                            >
                                                <span className="nb-menu__label">{t(`nav.${item.key}`)}</span>
                                                <ArrowRight className="flip-rtl" size={16} strokeWidth={1.75} aria-hidden="true" />
                                            </Link>
                                        </li>
                                    );
                                }
                                const isOpen = openKey === item.key;
                                const panelId = `nb-menu-${item.key}`;
                                return (
                                    <li key={item.key}>
                                        <button
                                            type="button"
                                            className={`nb-menu__item${isOpen || active ? ' is-active' : ''}`}
                                            aria-expanded={isOpen}
                                            aria-controls={panelId}
                                            onClick={() => setExpanded(isOpen ? undefined : item.key)}
                                        >
                                            <span className="nb-menu__label">{t(`nav.${item.key}`)}</span>
                                            <ChevronDown className="nb-menu__caret" size={16} strokeWidth={1.75} aria-hidden="true" />
                                        </button>
                                        <ul id={panelId} className="nb-menu__sub" hidden={!isOpen}>
                                            {(item.key === 'destinations' ? orderCountries(item.children, countryOrder) : item.children).map((child) => (
                                                <li key={child.key}>
                                                    <Link
                                                        to={child.to}
                                                        className="nb-menu__sublink"
                                                        aria-current={pathname === child.to ? 'page' : undefined}
                                                        onClick={() => onClose()}
                                                    >
                                                        {t(`nav.${child.key}`)}
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div className="nb-menu__lang">
                        <span>{t('nav.language')}</span>
                        <LangSwitch placement="up" />
                    </div>
                </div>

                <div className="nb-menu__foot">
                    <button
                        type="button"
                        className="btn btn--primary btn--block"
                        onClick={() => { onClose(); openInquiry(); }}
                    >
                        {t('nav.consultationLong')}
                    </button>
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp btn--block">
                        <FaWhatsapp size={20} aria-hidden="true" />
                        {t('nav.whatsappCta')}
                    </a>
                </div>
            </div>
        </>
    );
}

export default MobileMenu;
