"use client";
import Link from "@/shims/link";
import { usePathname, useRouter } from "@/shims/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/store";
import { logout, markNoticesRead } from "@/lib/repo";
import { timeAgo } from "./ui";

export function Header() {
  const { user, db, ready } = useSession();
  const path = usePathname();
  const dark = path === "/";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => { setOpen(false); setBell(false); setMenu(false); }, [path]);

  const notices = user ? db.notices.filter((n) => n.userId === user.id).slice(0, 12) : [];
  const unread = notices.filter((n) => !n.read).length;

  const home = user?.role === "admin" ? "/admin" : user?.role === "buyer" ? "/buyer" : "/account";
  const nav = [
    { href: "/buy", label: "ყიდვა" },
    { href: "/browse", label: "iPhone-ები" },
    { href: "/#plans", label: "პაკეტები" },
    { href: "/#faq", label: "FAQ" },
    { href: "/valuation", label: "შეფასება" },
  ];

  return (
    <header className={`sticky top-0 z-50 backdrop-blur-xl ${dark ? "bg-[#0f0f10] text-white" : "bg-canvas/80"}`}>
      <div className="container-x relative flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 text-[17px] font-bold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-ink ring-1 ring-white/15 text-sm font-bold text-white">₾</span>
          <span>iPhone<span className="text-brand-600">Market</span></span>
        </Link>

        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={`rounded-full px-4 py-2 text-sm font-medium transition ${dark ? "text-white/60 hover:text-white" : path === n.href ? "text-ink hover:bg-black/5" : "text-ink-soft hover:bg-black/5"}`}>{n.label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/sell" className={`btn hidden !py-2 sm:inline-flex ${dark ? "btn-green" : "btn-primary"}`}>გაყიდე iPhone</Link>
          {ready && user ? (
            <>
              <div className="relative">
                <button aria-label="შეტყობინებები" onClick={() => { setBell(!bell); setOpen(false); if (!bell) setTimeout(markNoticesRead, 1200); }} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-black/5">
                  🔔{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
                </button>
                {bell && (
                  <div className="card animate-pop absolute right-0 mt-2 text-ink w-80 max-w-[90vw] overflow-hidden shadow-lift">
                    <div className="border-b border-black/5 px-4 py-3 text-sm font-semibold">შეტყობინებები</div>
                    <div className="max-h-80 overflow-auto">
                      {notices.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-soft">ჯერ არაფერია</div>}
                      {notices.map((n) => (
                        <Link key={n.id} href={n.href} className={`block border-b border-black/5 px-4 py-3 text-sm hover:bg-black/[.03] ${n.read ? "" : "bg-brand-50/60"}`}>
                          <div>{n.text}</div><div className="mt-0.5 text-xs text-ink-mute">{timeAgo(n.createdAt)}</div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <button onClick={() => { setOpen(!open); setBell(false); }} className="flex items-center gap-2 rounded-full bg-black/5 py-1.5 pl-1.5 pr-3 text-sm font-medium hover:bg-black/10">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{user.name.trim()[0]}</span>
                  <span className="hidden sm:inline">{user.role === "admin" ? "ადმინი" : `User #${user.publicId}`}</span>
                </button>
                {open && (
                  <div className="card animate-pop absolute right-0 mt-2 text-ink w-60 overflow-hidden p-1.5 shadow-lift">
                    <div className="px-3 py-2 text-xs text-ink-soft">{user.email}</div>
                    <Link className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5" href={home}>{user.role === "admin" ? "ადმინ პანელი" : user.role === "buyer" ? "მყიდველის კაბინეტი" : "ჩემი კაბინეტი"}</Link>
                    {user.role !== "admin" && <Link className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5" href="/account">ჩემი განცხადებები</Link>}
                    <Link className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5" href="/messages">შეტყობინებები (ჩატი)</Link>
                    <button className="block w-full rounded-xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50" onClick={async () => { await logout(); router.push("/"); }}>გასვლა</button>
                  </div>
                )}
              </div>
            </>
          ) : ready ? (
            <Link href="/auth" className="btn btn-secondary !py-2">შესვლა</Link>
          ) : null}
          <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5 md:hidden" aria-label="მენიუ" onClick={() => setMenu(!menu)}>☰</button>
        </div>
      </div>
      {menu && (
        <div className="border-t border-black/5 bg-white p-3 md:hidden text-ink">
          {[...nav, { href: "/sell", label: "გაყიდე iPhone" }].map((n) => <Link key={n.href} href={n.href} className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-black/5">{n.label}</Link>)}
        </div>
      )}
    </header>
  );
}
