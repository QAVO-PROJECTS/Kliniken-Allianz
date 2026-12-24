import './ds.scss';
import { Link } from '../../i18n/routing.jsx';
import { useTranslation } from 'react-i18next';

/**
 * Figma "Breadcrumbs": 14px secondary links separated by "/", the current page
 * last in medium weight. `items` = [{ label, to }]; the last item is the page itself.
 */
function Breadcrumbs({ items }) {
    const { t } = useTranslation();
    return (
        <nav className="ds-breadcrumbs" aria-label={t('common.breadcrumbs', 'Breadcrumbs')}>
            <ol>
                {items.map((item, i) => {
                    const last = i === items.length - 1;
                    return (
                        <li key={item.to || item.label}>
                            {last ? (
                                <span aria-current="page">{item.label}</span>
                            ) : (
                                <>
                                    <Link to={item.to}>{item.label}</Link>
                                    <span className="ds-breadcrumbs__sep" aria-hidden="true">/</span>
                                </>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}

export default Breadcrumbs;
