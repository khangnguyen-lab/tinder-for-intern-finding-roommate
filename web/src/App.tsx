import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AppProvider, useApp, homeFor } from "@/lib/app-context";
import { ToastProvider } from "@/components/ui/toast";
import { BootSplash } from "@/components/BootSplash";
import { LandingPage } from "@/pages/Landing";
import { LoginPage, SignupPage } from "@/pages/Auth";
import { OnboardingPage, PendingPage } from "@/pages/Onboarding";
import { SwipePage } from "@/pages/Swipe";
import { MatchesPage } from "@/pages/Matches";
import { ProfilePage } from "@/pages/Profile";
import { AdminPage } from "@/pages/Admin";

function Guard({ children }: { children: ReactNode }) {
  const { user, booted } = useApp();
  if (!booted) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function BootGate({ children }: { children: ReactNode }) {
  const { booted } = useApp();
  return (
    <>
      <BootSplash ready={booted} />
      {children}
    </>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname.split("/")[1] || "home"}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/onboarding" element={<Guard><OnboardingPage /></Guard>} />
        <Route path="/pending" element={<Guard><PendingPage /></Guard>} />
        <Route path="/swipe" element={<Guard><SwipePage /></Guard>} />
        <Route path="/matches" element={<Guard><MatchesPage /></Guard>} />
        <Route path="/matches/:matchId" element={<Guard><MatchesPage /></Guard>} />
        <Route path="/profile" element={<Guard><ProfilePage /></Guard>} />
        <Route path="/admin" element={<Guard><AdminPage /></Guard>} />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </AnimatePresence>
  );
}

function HomeRedirect() {
  const { user } = useApp();
  return <Navigate to={homeFor(user)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ToastProvider>
          <BootGate>
            <AnimatedRoutes />
          </BootGate>
        </ToastProvider>
      </AppProvider>
    </BrowserRouter>
  );
}
