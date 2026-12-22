import './patterns.scss';
import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Figma "Accordion" (sanatorium rooms 116:10399): white card, #cdd5df outline,
 * 24px radius / padding; the header is a button (44px soft-blue icon disc,
 * 20px bold title, chevron) with aria-expanded; the panel is a region indented
 * to the title. Items open and close independently.
 * `items` = [{ id, title, icon: LucideIcon, content: node }].
 */
function Accordion({ items, defaultOpen = [] }) {
    const uid = useId();
    const [open, setOpen] = useState(() => new Set(defaultOpen));
    const toggle = (id) => setOpen((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });

    return (
        <ul className="p-accordion">
            {items.map(({ id, title, icon: Icon, content }) => {
                const expanded = open.has(id);
                const headId = `${uid}-${id}-head`;
                const panelId = `${uid}-${id}-panel`;
                return (
                    <li key={id} className={`p-accordion__item${expanded ? ' is-open' : ''}`}>
                        <h3 className="p-accordion__heading">
                            <button
                                type="button"
                                id={headId}
                                className="p-accordion__head"
                                aria-expanded={expanded}
                                aria-controls={panelId}
                                onClick={() => toggle(id)}
                            >
                                {Icon && (
                                    <span className="p-accordion__icon" aria-hidden="true">
                                        <Icon size={24} strokeWidth={1.5} />
                                    </span>
                                )}
                                <span className="p-accordion__title">{title}</span>
                                <ChevronDown className="p-accordion__chevron" size={24} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        </h3>
                        <div id={panelId} role="region" aria-labelledby={headId} className="p-accordion__panel" hidden={!expanded}>
                            {content}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

export default Accordion;
