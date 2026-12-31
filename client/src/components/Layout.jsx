import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import Navbar, { MobileTabBar, SideRail } from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import ChatDrawer from "./ChatDrawer.jsx";
import ToastHost from "./ToastHost.jsx";
import VerificationBanner from "./VerificationBanner.jsx";
import { isDemo } from "../api/index.js";
import { selectIsAuthed } from "../app/authSlice.js";

export default function Layout() {
  const location = useLocation();
  const isAuthed = useSelector(selectIsAuthed);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-paper">
      {isDemo ? (
        <div className="border-b border-ink-100 bg-sand px-4 py-1.5 text-center text-[10.5px] font-medium text-ink-500">
          Demo build · data stays in this browser only · the real app with a database ships in the zip
        </div>
      ) : null}
      <SideRail />
      <div className="lg:pl-[88px]">
        <Navbar />
        {isAuthed ? <VerificationBanner /> : null}
        <main className="pb-24 lg:pb-4">
          <Outlet />
        </main>
        <Footer />
      </div>
      <ChatDrawer />
      <ToastHost />
      <MobileTabBar />
    </div>
  );
}
