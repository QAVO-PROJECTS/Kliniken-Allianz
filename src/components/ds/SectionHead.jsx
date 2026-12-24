import './ds.scss';

/**
 * Figma "Section Head": H2 (48 / 36 / 28, regular with a bold accent word),
 * a short aside, and an optional action at the end of the row.
 * `title` is usually <RichText> so translators can mark the bold word.
 */
function SectionHead({ id, title, aside, action, as: Tag = 'h2' }) {
    return (
        <div className="ds-section-head">
            <Tag id={id} className="ds-section-head__title">{title}</Tag>
            {aside && <p className="ds-section-head__aside">{aside}</p>}
            {action && <div className="ds-section-head__action">{action}</div>}
        </div>
    );
}

export default SectionHead;
