import { NavLink } from "react-router-dom";
import "../../../components/ds/ds.scss";
import "../extras/extras.scss";

/** Figma: "Məqalələr · 8" and "Kateqoriyalar · 2" share the blog page; the counts come from the API (null while loading). */
function BlogTabs({ count, categoryCount }) {
    return (
        <nav className="ds-tabs cms-extras-tabs" aria-label="Bloq bölmələri">
            <NavLink to="/admin/blog" end className="ds-tabs__tab">Məqalələr{count != null ? ` · ${count}` : ""}</NavLink>
            <NavLink to="/admin/blog/categories" className="ds-tabs__tab">Kateqoriyalar{categoryCount != null ? ` · ${categoryCount}` : ""}</NavLink>
        </nav>
    );
}

export default BlogTabs;
