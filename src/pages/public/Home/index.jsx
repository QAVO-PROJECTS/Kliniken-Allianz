import './sections/sections.scss';
import HomeHero from './sections/HomeHero.jsx';
import HomeNetwork from './sections/HomeNetwork.jsx';
import HomeJourney from './sections/HomeJourney.jsx';
import HomeServices from './sections/HomeServices.jsx';
import HomeHospitals from './sections/HomeHospitals.jsx';
import HomeReviews from './sections/HomeReviews.jsx';
import HomeBlog from './sections/HomeBlog.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';
import { usePage } from '../../../features/site/pageContent.js';
import SeoTags from '../../../features/site/SeoTags.jsx';

// V1 home sections, replaced by the V2 design. Kept in the repo, not rendered.
// HomeAbout, HomeTour and HomeSurvey are not in the Figma home page at all.
// import './index.scss';
// import HomeBanner from './HomeBanner/index.jsx';
// import HomeFeatures from './HomeFeatures/index.jsx';
// import HomeSurvey from './HomeSurvey/index.jsx';
// import HomeAbout from './HomeAbout/index.jsx';
// import HomeProcess from './HomeProcess/index.jsx';
// import HomeServices from './HomeServices/index.jsx';
// import HomeClinic from './HomeClinic/index.jsx';
// import HomeHotel from './HomeHotel/index.jsx';
// import HomeTour from './HomeTour/index.jsx';
// import HomeComment from './HomeComment/index.jsx';

/**
 * V2 home page (Figma "Ana səhifə — Desktop 1440"):
 * hero · partner network + metrics · process · services · partner hospitals ·
 * reviews · latest posts · contact band.
 * The CMS page "home" switches the sections: one it leaves out (hidden) is not shown.
 * Title and description come from the SEO row of "/".
 */
function Home() {
    const { shows } = usePage('home');
    return (
        <div className="home-v2">
            {/* index.html carries the same brand title until the CMS row arrives. */}
            <SeoTags title="Kliniken Allianz" />
            {shows('hero') && <HomeHero />}
            {shows('network') && <HomeNetwork />}
            {shows('journey') && <HomeJourney />}
            {shows('services') && <HomeServices />}
            {shows('hospitals') && <HomeHospitals />}
            {shows('reviews') && <HomeReviews />}
            {shows('blog') && <HomeBlog />}
            {shows('contactBand') && <ContactBand />}
        </div>
    );
}

export default Home;
