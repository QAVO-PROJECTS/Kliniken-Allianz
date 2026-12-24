import './patterns.scss';
import Breadcrumbs from '../ds/Breadcrumbs.jsx';

/**
 * Figma inner-page head: breadcrumbs, then the H1 (64 / 48 / 34, brand colour)
 * with an intro block (bold kicker + short text, 420px) at the end of the row.
 * Stacks below 1200.
 */
function PageHead({ crumbs, title, kicker, intro, id }) {
    return (
        <div className="p-page-head">
            <Breadcrumbs items={crumbs} />
            <div className="p-page-head__row">
                <h1 id={id} className="p-page-head__title">{title}</h1>
                {(kicker || intro) && (
                    <div className="p-page-head__intro">
                        {kicker && <p className="p-page-head__kicker">{kicker}</p>}
                        {intro && <p className="p-page-head__text">{intro}</p>}
                    </div>
                )}
            </div>
        </div>
    );
}

export default PageHead;
