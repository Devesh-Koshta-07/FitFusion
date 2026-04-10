import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider } from "./contexts/AuthContext";
import { StoreProvider } from "./contexts/StoreContext";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Store from "./pages/Store";
import ProductDetail from "./pages/ProductDetail";
import Admin from "./pages/Admin";
import DashboardOverview from "./pages/dashboard/DashboardOverview";
import DashboardMembership from "./pages/dashboard/DashboardMembership";
import DashboardAttendance from "./pages/dashboard/DashboardAttendance";
import DashboardOrders from "./pages/dashboard/DashboardOrders";
import DashboardAI from "./pages/dashboard/DashboardAI";
import DashboardPrograms from "./pages/dashboard/DashboardPrograms";
import DashboardDreamPhase from "./pages/dashboard/DashboardDreamPhase";
import Experiences from "./pages/Experiences";
import ExperiencesMessages from "./pages/ExperiencesMessages";
import ExperiencesNotifications from "./pages/ExperiencesNotifications";
import ExperiencesPeople from "./pages/ExperiencesPeople";
import ExperiencesProfile from "./pages/ExperiencesProfile";


function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/experiences" component={Experiences} />
      <Route path="/experiences/people" component={ExperiencesPeople} />
      <Route path="/experiences/notifications" component={ExperiencesNotifications} />
      <Route path="/experiences/messages" component={ExperiencesMessages} />
      <Route path="/experiences/profile" component={ExperiencesProfile} />
      <Route path="/experiences/profile/:username">
        {() => <ExperiencesProfile />}
      </Route>
      <Route path="/store" component={Store} />
      <Route path="/store/product/:slug">
        {(params) => <ProductDetail slug={params.slug} />}
      </Route>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/dashboard" component={DashboardOverview} />
      <Route path="/dashboard/membership" component={DashboardMembership} />
      <Route path="/dashboard/attendance" component={DashboardAttendance} />
      <Route path="/dashboard/orders" component={DashboardOrders} />
      <Route path="/dashboard/ai" component={DashboardAI} />
      <Route path="/dashboard/programs" component={DashboardPrograms} />
      <Route path="/dashboard/programs/dream/:planId/:phaseSlug">
        {(params) => <DashboardDreamPhase planId={params.planId} phaseSlug={params.phaseSlug} />}
      </Route>
      <Route path="/admin" component={Admin} />
      <Route path="/404" component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <AuthProvider>
          <StoreProvider>
            <TooltipProvider>
              <Toaster />
              <Router />
            </TooltipProvider>
          </StoreProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
