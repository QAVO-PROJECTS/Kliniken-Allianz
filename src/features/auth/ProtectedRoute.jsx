import {Navigate, useLocation} from "react-router-dom";
import {ADMIN_LOGIN} from "../../components/admin/shared/navItems.js";
import {isAuthenticated} from "./authStorage.js";

/** Guards admin routes: requires a non-expired admin JWT. */
const ProtectedRoute = ({children}) => {
    const location = useLocation();
    if (!isAuthenticated()) {
        return <Navigate to={ADMIN_LOGIN} replace state={{from: location.pathname}}/>;
    }
    return children;
};

export default ProtectedRoute;
