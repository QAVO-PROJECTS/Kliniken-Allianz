import './sections/sections.scss';
import HomeHero from './sections/HomeHero.jsx';
import HomeNetwork from './sections/HomeNetwork.jsx';
import HomeJourney from './sections/HomeJourney.jsx';
import HomeServices from './sections/HomeServices.jsx';
import HomeHospitals from './sections/HomeHospitals.jsx';
import HomeReviews from './sections/HomeReviews.jsx';
import HomeBlog from './sections/HomeBlog.jsx';
import ContactBand from '../../../components/patterns/ContactBand.jsx';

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
 */
function Home() {
    return (
        <div className="home-v2">
            <HomeHero />
            <HomeNetwork />
            <HomeJourney />
            <HomeServices />
            <HomeHospitals />
            <HomeReviews />
            <HomeBlog />
            <ContactBand />
        </div>
    );
}

export default Home;
