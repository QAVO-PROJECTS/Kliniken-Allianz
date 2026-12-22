import { useGetAllNewspaperQuery } from "../../../api/userApi.js";
import { useTranslation } from "react-i18next";
import LocaleBadges from "../../../components/admin/cms/LocaleBadges.jsx";
import { CMS_LOCALES } from "../../../components/admin/cms/locales.js";
import { AlertIcon } from "../../../components/admin/CmsIcons.jsx";
import { BLOG_CATEGORIES, categoryPath } from "../../../config/blog.js";
import BlogTabs from "./BlogTabs.jsx";
import "../clinics/clinics.scss";

/** Figma "CMS — Bloq · Kateqoriyalar" (238:46679 · mobile 238:48482). Read-only until the API has categories. */
function BlogCategories() {
    const { t, i18n } = useTranslation();
    const { data } = useGetAllNewspaperQuery();
    const total = Array.isArray(data?.data) ? data.data.length : null;
    const names = (key) => Object.fromEntries(CMS_LOCALES.map((lng) => [lng, i18n.exists(`blogV2.categories.${key}`, { lng }) ? t(`blogV2.categories.${key}`, { lng }) : ""]));

    return (
        <div className="cms-page cms-clinics">
            <title>Bloq kateqoriyaları | Kliniken Allianz CMS</title>
            <div className="cms-head">
                <div className="cms-head__text">
                    <h1>Bloq</h1>
                    <p>2 kateqoriya · saytın /az/blog bölmələri</p>
                </div>
            </div>
            <BlogTabs count={total} />
            <div className="cms-alert cms-alert--warning">
                <AlertIcon size={18} />
                <div>
                    <strong>Kateqoriyalar hələ API-də yoxdur</strong>
                    <p>Bütün məqalələr «Xəbərlər» bölməsində göstərilir; «Pasiyent üçün faydalı» backend kateqoriya sahəsi əlavə edənə qədər boş qalır.</p>
                </div>
            </div>
            <div className="cms-card cms-table-card">
                <table className="cms-table">
                    <caption className="visually-hidden">Kateqoriyalar</caption>
                    <thead>
                        <tr><th scope="col">Kateqoriya</th><th scope="col">Ünvan</th><th scope="col">Məqalələr</th><th scope="col" className="cms-hide-sm">Tərcümələr</th></tr>
                    </thead>
                    <tbody>
                        {BLOG_CATEGORIES.map((c, i) => (
                            <tr key={c.key}>
                                <td><strong>{names(c.key).az || c.key}</strong></td>
                                <td className="is-muted">/az{categoryPath(c.slug)}</td>
                                <td>{i === 0 ? (total ?? "—") : 0}</td>
                                <td className="cms-hide-sm"><LocaleBadges values={names(c.key)} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default BlogCategories;
