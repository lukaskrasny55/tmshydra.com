import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { FeaturedProjects } from './components/FeaturedProjects';
import { Testimonials } from './components/Testimonials';
import { Calculator } from './components/Calculator';
import { BookingCalendar } from './components/BookingCalendar';
import { CityLinks } from './components/CityLinks';
import { HomeIntro } from './components/HomeIntro';
import { Footer } from './components/Footer';
import { CookieConsent } from './components/CookieConsent';

import { ROUTE_PATHS, getSlugForPath } from './routePaths';
import { Seo } from './components/Seo';
import { GoogleAds, trackConversion } from './components/GoogleAds';
import { captureAttribution } from './attribution';
import { SeoCityPage } from './components/SeoCityPage';
import GoogleAnalytics from './components/GoogleAnalytics';
import MetaPixel from './components/MetaPixel';
import { MobileCallBar } from './components/MobileCallBar';

const AboutPage = lazy(() =>
  import('./components/pages/AboutPage').then(module => ({
    default: module.AboutPage
  }))
);

const ServicesPage = lazy(() =>
  import('./components/pages/ServicesPage').then(module => ({
    default: module.ServicesPage
  }))
);

const OtherServicesPage = lazy(() =>
  import('./components/pages/OtherServicesPage').then(module => ({
    default: module.OtherServicesPage
  }))
);

const ProjectsPage = lazy(() =>
  import('./components/pages/ProjectsPage').then(module => ({
    default: module.ProjectsPage
  }))
);

const ProjectDetailPage = lazy(() =>
  import('./components/pages/ProjectDetailPage').then(module => ({
    default: module.ProjectDetailPage
  }))
);

const NotFoundPage = lazy(() =>
  import('./components/pages/NotFoundPage').then(module => ({
    default: module.NotFoundPage
  }))
);

const TechPage = lazy(() =>
  import('./components/pages/TechPage').then(module => ({
    default: module.TechPage
  }))
);

const ContactPage = lazy(() =>
  import('./components/pages/ContactPage').then(module => ({
    default: module.ContactPage
  }))
);

const FAQPage = lazy(() =>
  import('./components/pages/FAQPage').then(module => ({
    default: module.FAQPage
  }))
);

const PriceLandingPage = lazy(() =>
  import('./components/pages/PriceLandingPage').then(module => ({
    default: module.PriceLandingPage
  }))
);

const SosLandingPage = lazy(() =>
  import('./components/pages/SosLandingPage').then(module => ({
    default: module.SosLandingPage
  }))
);

const BytoveDomyPage = lazy(() =>
  import('./components/pages/BytoveDomyPage').then(module => ({
    default: module.BytoveDomyPage
  }))
);

const PrivacyPolicyPage = lazy(() =>
  import('./components/pages/PrivacyPolicyPage').then(module => ({
    default: module.PrivacyPolicyPage
  }))
);

const TermsPage = lazy(() =>
  import('./components/pages/TermsPage').then(module => ({
    default: module.TermsPage
  }))
);

const BlogPage = lazy(() =>
  import('./components/pages/BlogPage').then(module => ({
    default: module.BlogPage
  }))
);

const BlogPostPage = lazy(() =>
  import('./components/pages/BlogPostPage').then(module => ({
    default: module.BlogPostPage
  }))
);

const HomePage: React.FC = () => (
  <main className="w-full overflow-x-hidden">
    <Hero />
    <FeaturedProjects />
    <HomeIntro />
    <Testimonials />
    <Calculator />
    <BookingCalendar />
    <CityLinks />
  </main>
);

const Layout: React.FC = () => {
  const location = useLocation();

  // Remember where the visitor came from (first touch of the visit) and count
  // every tap on ANY tel: link as a call click, so no phone link can be missed
  // by a forgotten onClick. trackConversion('call') ignores repeats within a
  // few seconds, so links that already call it are not counted twice.
  useEffect(() => {
    captureAttribution();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.('a[href^="tel:"]');
      if (link) trackConversion('call');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0);
      return;
    }

    // Cross-page anchor links (e.g. city landing page -> /#calendar) used to
    // leave the visitor at the top of the home page: a single smooth scroll
    // got lost while the page was still laying out. Jump right away, then
    // re-align a couple of times as images/layout settle; stop as soon as
    // the visitor scrolls themselves.
    const id = decodeURIComponent(location.hash.slice(1));
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('touchstart', cancel, { passive: true });
    window.addEventListener('keydown', cancel);

    const align = () => {
      if (cancelled) return;
      const el = document.getElementById(id);
      if (!el) return;
      const scrollMt = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      const target = el.getBoundingClientRect().top + window.scrollY - scrollMt;
      if (Math.abs(window.scrollY - target) > 4) {
        window.scrollTo({ top: Math.max(0, target), behavior: 'auto' });
      }
    };

    align();
    const timers = [150, 500, 1200].map((ms) => window.setTimeout(align, ms));

    return () => {
      timers.forEach(window.clearTimeout);
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
      window.removeEventListener('keydown', cancel);
    };
  }, [location.pathname, location.hash]);

  // Only exact static routes use the generic seoData-driven <Seo>. Dynamic
  // realizácia pages and unknown/404 paths render their own <Helmet> (with
  // their own title/description, and noindex for 404s) — skip the generic
  // one here so the two don't fight over the <title>/meta tags.
  const isKnownStaticRoute = (Object.values(ROUTE_PATHS) as string[]).includes(location.pathname);

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      {isKnownStaticRoute && <Seo slug={getSlugForPath(location.pathname)} />}
      <GoogleAds />
      <GoogleAnalytics />
      <MetaPixel />

      <Navbar showCalculator={true} />

      <Suspense fallback={<div className="p-10">Načítava sa...</div>}>
        <div className="flex-grow">
          <Outlet />
        </div>
      </Suspense>

      <Footer />
      <CookieConsent />
      <MobileCallBar />
    </div>
  );
};

const MainSite: React.FC = () => {
  const navigate = useNavigate();
  const goHome = () => navigate(ROUTE_PATHS.home);
  const goContact = () => navigate(ROUTE_PATHS.contact);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="o-nas" element={<AboutPage onBack={goHome} />} />
        <Route
          path="sluzby"
          element={<ServicesPage onBack={goHome} onNavigateToContact={goContact} />}
        />
        <Route
          path="ostatne-sluzby"
          element={<OtherServicesPage onBack={goHome} onNavigateToContact={goContact} />}
        />
        <Route path="realizacie" element={<ProjectsPage onBack={goHome} />} />
        <Route path="realizacie/:slug" element={<ProjectDetailPage />} />
        <Route path="technologie" element={<TechPage onBack={goHome} />} />
        <Route path="kontakt" element={<ContactPage />} />
        <Route path="caste-otazky" element={<FAQPage />} />
        <Route path="blog" element={<BlogPage />} />
        <Route path="blog/:slug" element={<BlogPostPage />} />
        <Route path="hydroizolacia-plochej-strechy-cena" element={<PriceLandingPage />} />
        <Route path="oprava-zatekajucej-strechy" element={<SosLandingPage />} />
        <Route path="hydroizolacia-strechy-bytoveho-domu" element={<BytoveDomyPage />} />
        <Route path="ochrana-osobnych-udajov" element={<PrivacyPolicyPage />} />
        <Route path="obchodne-podmienky" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/sluzby/:service/:city" element={<SeoCityPage />} />
      <Route path="*" element={<MainSite />} />
    </Routes>
  );
};

export default App;
