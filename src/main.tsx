import React, { Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { Providers } from "./components/Providers";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { usePathname, ParamsCtx } from "./shims/navigation";
import Home from "./app/page";
import Browse from "./app/browse/page";
import Sell from "./app/sell/page";
import Buy from "./app/buy/page";
import Auth from "./app/auth/page";
import Demo from "./app/demo/page";
import Valuation from "./app/valuation/page";
import Account from "./app/account/page";
import Buyer from "./app/buyer/page";
import Messages from "./app/messages/page";
import Admin from "./app/admin/page";
import Listing from "./app/listing/[id]/page";

const routes: Record<string, React.ComponentType> = {
  "/": Home, "/browse": Browse, "/sell": Sell, "/buy": Buy, "/auth": Auth, "/demo": Demo, "/valuation": Valuation,
  "/account": Account, "/buyer": Buyer, "/messages": Messages, "/admin": Admin,
};

function App() {
  const path = usePathname();
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  const m = path.match(/^\/listing\/([^/]+)$/);
  const Page = m ? Listing : routes[path] ?? Home;
  return (
    <ParamsCtx.Provider value={m ? { id: m[1] } : {}}>
      <Header /><main className="min-h-[70vh] pb-24"><Suspense fallback={null}><Page /></Suspense></main><Footer />
    </ParamsCtx.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<Providers><App /></Providers>);
