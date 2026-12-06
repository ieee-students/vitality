import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { MetaNav } from "./components/MetaNav";
import { DashboardOptionsBar, ScopeBar } from "./components/ScopeBar";
import { scopeHomePath } from "./domain/scope";
import { BranchPage } from "./pages/BranchPage";
import { DashboardPage } from "./pages/DashboardPage";
import { HelpPage } from "./pages/HelpPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { ChapterApp, RequireChapterData } from "./pages/chapters/ChapterApp";
import { ChapterDashboardPage } from "./pages/chapters/ChapterDashboardPage";
import { ChapterHelpPage } from "./pages/chapters/ChapterHelpPage";
import { ChapterOnboardingPage } from "./pages/chapters/ChapterOnboardingPage";
import { useAppState } from "./state/AppState";

function RequireData() {
  const { status, model } = useAppState();
  if (status === "loading") {
    return (
      <div className="page">
        <p className="loading">Loading the file stored in this browser…</p>
      </div>
    );
  }
  if (!model) return <OnboardingPage />;
  return <Outlet />;
}

function Frame() {
  const { pathname } = useLocation();
  const showScope = pathname !== "/how-to-export";
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <MetaNav />
      <div className="sticky-top">
        <Header />
        {showScope ? <ScopeBar /> : null}
      </div>
      {showScope ? <DashboardOptionsBar /> : null}
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

function HomeRoute() {
  const { model } = useAppState();
  if (model && model.scope.level !== "mga") {
    return <Navigate to={scopeHomePath(model.scope)} replace />;
  }
  return <DashboardPage />;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="sbc" element={<ChapterApp />}>
          <Route path="how-to-export" element={<ChapterHelpPage />} />
          <Route path="update" element={<ChapterOnboardingPage />} />
          <Route element={<RequireChapterData />}>
            <Route index element={<ChapterDashboardPage />} />
            <Route path=":regionCode" element={<ChapterDashboardPage />} />
            <Route path=":regionCode/:sectionSlug" element={<ChapterDashboardPage />} />
          </Route>
        </Route>
        <Route element={<Frame />}>
          <Route path="how-to-export" element={<HelpPage />} />
          <Route element={<RequireData />}>
            <Route index element={<HomeRoute />} />
            <Route path=":regionCode" element={<DashboardPage />} />
            <Route path=":regionCode/:sectionSlug" element={<DashboardPage />} />
            <Route path=":regionCode/:sectionSlug/:branchSlug" element={<BranchPage />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
