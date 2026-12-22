import {Navigate} from "react-router-dom";
import {ADMIN_HOME} from "../../components/admin/shared/navItems.js";
import {isAuthenticated} from "./authStorage.js";

/** Renders its children (the login page) only for visitors who are not signed in. */
const GuestRoute = ({children, redirectTo = ADMIN_HOME}) =>
    isAuthenticated() ? <Navigate to={redirectTo} replace/> : children;

export default GuestRoute;
