import { NavLink } from "react-router-dom";
import "../../../components/ds/ds.scss";
import "../extras/extras.scss";

/** Figma: "Məqalələr" and "Kateqoriyalar" share the blog page. */
function BlogTabs({ count }) {
    return (
        <nav className="ds-tabs cms-extras-tabs" aria-label="Bloq bölmələri">
            <NavLink to="/admin/blog" end className="ds-tabs__tab">Məqalələr{count != null ? ` · ${count}` : ""}</NavLink>
            <NavLink to="/admin/blog/categories" className="ds-tabs__tab">Kateqoriyalar · 2</NavLink>
        </nav>
    );
}

export default BlogTabs;
