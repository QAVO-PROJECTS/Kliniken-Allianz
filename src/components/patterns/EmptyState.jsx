import './patterns.scss';

/**
 * Figma "Empty State": #f6f8fb panel, icon tile, title, description and an
 * optional action (e.g. "Filtri sıfırla", "WhatsApp-da yazın").
 */
function EmptyState({ icon: Icon, title, description, action, live = false }) {
    return (
        <div className="p-empty" role={live ? 'status' : undefined}>
            {Icon && <span className="p-empty__icon" aria-hidden="true"><Icon size={24} strokeWidth={1.5} /></span>}
            <p className="p-empty__title">{title}</p>
            {description && <p className="p-empty__desc">{description}</p>}
            {action && <div className="p-empty__action">{action}</div>}
        </div>
    );
}

export default EmptyState;
