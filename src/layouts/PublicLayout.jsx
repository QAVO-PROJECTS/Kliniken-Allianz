import {Outlet} from "../i18n/routing.jsx";
import {useTranslation} from "react-i18next";
import Navbar from "../components/layout/Navbar/index.jsx";
import Footer from "../components/layout/Footer/index.jsx";
import ScrollToTop from "../components/layout/ScrollToTop/index.jsx";
import WhatsAppFab from "../features/whatsapp/WhatsAppFab.jsx";
import InquiryProvider from "../features/inquiry/InquiryProvider.jsx";
import LangAlternates from "../i18n/LangAlternates.jsx";

function PublicLayout() {
    const {t} = useTranslation();
    return (
        <InquiryProvider>
            <a href="#main" className="skip-link">{t("common.skipToContent", "Skip to main content")}</a>
            <LangAlternates/>
            <ScrollToTop/>
            <Navbar/>
            <main id="main" tabIndex={-1} className="site-main">
                <Outlet/>
            </main>
            <Footer/>
            <WhatsAppFab/>
        </InquiryProvider>
    );
}

export default PublicLayout;
