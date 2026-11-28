import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ChapterHeader } from "../../components/chapters/ChapterHeader";
import { ChapterScopeBar } from "../../components/chapters/ChapterScopeBar";
import { Footer } from "../../components/Footer";
import { MetaNav } from "../../components/MetaNav";
import { ChapterStateProvider, useChapterState } from "../../state/ChapterState";
import { ChapterOnboardingPage } from "./ChapterOnboardingPage";

export function RequireChapterData() {
  const { status, model } = useChapterState();
  if (status === "loading") {
    return (
      <div className="page">
        <p className="loading">Loading chapter data stored in this browser…</p>
      </div>
    );
  }
  if (!model) return <ChapterOnboardingPage />;
  return <Outlet />;
}

function ChapterFrame() {
  const { pathname } = useLocation();
  const { model } = useChapterState();
  const help = pathname.endsWith("/how-to-export");
  const update = pathname.endsWith("/update");

  useEffect(() => {
    if (help) document.title = "How to export chapter data";
    else if (update) document.title = "Update chapter data";
    else if (model) document.title = `${model.society} chapters`;
    else document.title = "Chapter analytics";
    return () => {
      document.title = "Student Branch Vitality Analytics";
    };
  }, [help, update, model]);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <MetaNav />
      <div className="sticky-top">
        <ChapterHeader />
        <ChapterScopeBar />
      </div>
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

export function ChapterApp() {
  return (
    <ChapterStateProvider>
      <ChapterFrame />
    </ChapterStateProvider>
  );
}
