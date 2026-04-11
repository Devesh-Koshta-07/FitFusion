import { Suspense, lazy, type ReactNode, useEffect, useMemo } from "react";
import { Route, Switch, useLocation } from "wouter";
import Seo from "@/components/Seo";
import {
  DEFAULT_DESCRIPTION,
  SITE_NAME,
  buildAbsoluteUrl,
} from "@/lib/site";
import Home from "@/pages/Home";

const Store = lazy(() => import("@/pages/Store"));
const ProductDetail = lazy(() => import("@/pages/ProductDetail"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const DashboardOverview = lazy(
  () => import("@/pages/dashboard/DashboardOverview")
);
const DashboardMembership = lazy(
  () => import("@/pages/dashboard/DashboardMembership")
);
const DashboardAttendance = lazy(
  () => import("@/pages/dashboard/DashboardAttendance")
);
const DashboardOrders = lazy(
  () => import("@/pages/dashboard/DashboardOrders")
);
const DashboardAI = lazy(() => import("@/pages/dashboard/DashboardAI"));
const DashboardPrograms = lazy(
  () => import("@/pages/dashboard/DashboardPrograms")
);
const DashboardDreamPhase = lazy(
  () => import("@/pages/dashboard/DashboardDreamPhase")
);
const Experiences = lazy(() => import("@/pages/Experiences"));
const ExperiencesPeople = lazy(() => import("@/pages/ExperiencesPeople"));
const ExperiencesNotifications = lazy(
  () => import("@/pages/ExperiencesNotifications")
);
const ExperiencesMessages = lazy(
  () => import("@/pages/ExperiencesMessages")
);
const ExperiencesProfile = lazy(() => import("@/pages/ExperiencesProfile"));
const Admin = lazy(() => import("@/pages/Admin"));
const NotFound = lazy(() => import("@/pages/NotFound"));

function ScrollToTop() {
  const [location] = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location]);

  return null;
}

function DashboardRoot() {
  const [location] = useLocation();
  const hasFeatureSearch = useMemo(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return new URLSearchParams(window.location.search).has("feature");
  }, [location]);

  return hasFeatureSearch ? <Dashboard /> : <DashboardOverview />;
}

function RouteLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#071113]">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#CCFF00]/20 border-t-[#CCFF00]" />
    </div>
  );
}

function DeferredRoute({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteLoader />}>{children}</Suspense>;
}

const homeStructuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: buildAbsoluteUrl("/"),
    description: DEFAULT_DESCRIPTION,
  },
  {
    "@context": "https://schema.org",
    "@type": "HealthClub",
    name: SITE_NAME,
    url: buildAbsoluteUrl("/"),
    image: buildAbsoluteUrl("/images/gym-hero-bg.png"),
    description: DEFAULT_DESCRIPTION,
    areaServed: "India",
  },
];

function App() {
  return (
    <>
      <ScrollToTop />

      <Switch>
        <Route path="/">
          <>
            <Seo
              title="AI Gym Management, Member Dashboard and Wellness Store"
              description="FiTusion helps gyms and members manage workouts, nutrition, memberships, storefront orders, and AI coaching in one premium experience."
              path="/"
              structuredData={homeStructuredData}
            />
            <Home />
          </>
        </Route>

        <Route path="/store">
          <>
            <Seo
              title="Storefront for Fitness, Nutrition and Recovery Essentials"
              description="Browse the FiTusion store for supplements, wellness essentials, and curated fitness products."
              path="/store"
            />
            <DeferredRoute>
              <Store />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/store/product/:slug">
          {(params) => (
            <DeferredRoute>
              <ProductDetail slug={params.slug} />
            </DeferredRoute>
          )}
        </Route>

        <Route path="/experiences">
          <>
            <Seo
              title="Community Experiences and Member Stories"
              description="Explore FiTusion experiences, community stories, and social motivation built for members."
              path="/experiences"
            />
            <DeferredRoute>
              <Experiences />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/experiences/people">
          <>
            <Seo
              title="Community People"
              description="Connect with members and discover who is active in the FiTusion community."
              path="/experiences/people"
              noIndex
            />
            <DeferredRoute>
              <ExperiencesPeople />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/experiences/notifications">
          <>
            <Seo
              title="Community Notifications"
              description="Review your FiTusion community notifications."
              path="/experiences/notifications"
              noIndex
            />
            <DeferredRoute>
              <ExperiencesNotifications />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/experiences/messages">
          <>
            <Seo
              title="Community Messages"
              description="Review your FiTusion community messages."
              path="/experiences/messages"
              noIndex
            />
            <DeferredRoute>
              <ExperiencesMessages />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/experiences/profile">
          <>
            <Seo
              title="Community Profile"
              description="Review a FiTusion community profile."
              path="/experiences/profile"
              noIndex
            />
            <DeferredRoute>
              <ExperiencesProfile />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/experiences/profile/:username">
          <>
            <Seo
              title="Community Profile"
              description="Review a FiTusion community profile."
              noIndex
            />
            <DeferredRoute>
              <ExperiencesProfile />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/login">
          <>
            <Seo
              title="Member Login"
              description="Sign in to FiTusion to access your member dashboard, storefront orders, and AI coaching tools."
              path="/login"
              noIndex
            />
            <DeferredRoute>
              <Login />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/register">
          <>
            <Seo
              title="Create Your Account"
              description="Create a FiTusion account to unlock memberships, attendance tracking, and AI fitness tools."
              path="/register"
              noIndex
            />
            <DeferredRoute>
              <Register />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/dashboard/programs/dream/:planId/:phaseSlug">
          {(params) => (
            <>
              <Seo
                title="Dream Physique Phase"
                description="Private phase-by-phase execution page for your FiTusion dream physique roadmap."
                noIndex
              />
              <DeferredRoute>
                <DashboardDreamPhase
                  planId={params.planId}
                  phaseSlug={params.phaseSlug}
                />
              </DeferredRoute>
            </>
          )}
        </Route>

        <Route path="/dashboard/programs">
          <>
            <Seo
              title="Training Programs"
              description="Private FiTusion member program tracking and dream physique roadmap tools."
              path="/dashboard/programs"
              noIndex
            />
            <DeferredRoute>
              <DashboardPrograms />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/dashboard/ai">
          <>
            <Seo
              title="AI Studio"
              description="Private AI coaching, dream physique planning, and nutrition tools for FiTusion members."
              path="/dashboard/ai"
              noIndex
            />
            <DeferredRoute>
              <DashboardAI />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/dashboard/orders">
          <>
            <Seo
              title="Order History"
              description="Private order history for your FiTusion storefront purchases."
              path="/dashboard/orders"
              noIndex
            />
            <DeferredRoute>
              <DashboardOrders />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/dashboard/attendance">
          <>
            <Seo
              title="Attendance"
              description="Private attendance history and check-in tools for FiTusion members."
              path="/dashboard/attendance"
              noIndex
            />
            <DeferredRoute>
              <DashboardAttendance />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/dashboard/membership">
          <>
            <Seo
              title="Membership"
              description="Private membership management and renewal tools for FiTusion members."
              path="/dashboard/membership"
              noIndex
            />
            <DeferredRoute>
              <DashboardMembership />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/dashboard">
          <>
            <Seo
              title="Member Dashboard"
              description="Private member dashboard for FiTusion."
              path="/dashboard"
              noIndex
            />
            <DeferredRoute>
              <DashboardRoot />
            </DeferredRoute>
          </>
        </Route>

        <Route path="/admin">
          <>
            <Seo
              title="Admin Panel"
              description="Private FiTusion admin operations dashboard."
              path="/admin"
              noIndex
            />
            <DeferredRoute>
              <Admin />
            </DeferredRoute>
          </>
        </Route>

        <Route>
          <>
            <Seo
              title="Page Not Found"
              description="The page you requested could not be found."
              noIndex
            />
            <DeferredRoute>
              <NotFound />
            </DeferredRoute>
          </>
        </Route>
      </Switch>
    </>
  );
}

export default App;
