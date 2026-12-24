import { Navigate, useParams } from '../../../i18n/routing.jsx';

import NotFound from '../NotFound/index.jsx';

// V1 service pages used API ids (/services/<uuid> or a number). V2 has no
// service detail page, so those old links land on the overview; any other
// unknown /services/<slug> is a 404.
const LEGACY_ID = /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

function LegacyService() {
    const { id } = useParams();
    return LEGACY_ID.test(id) ? <Navigate to="/services" replace /> : <NotFound />;
}

export default LegacyService;
