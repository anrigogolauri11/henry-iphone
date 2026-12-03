"use client";
import { useRouter } from "@/shims/navigation";
import { login } from "@/lib/repo";
import { resetDemo, useSession } from "@/lib/store";
import { useToast } from "@/components/Providers";

const ACCOUNTS = [
  { email: "seller@demo.ge", pw: "demo1234", title: "გამყიდველი — User #1048", d: "აქვს განცხადება iPhone 16 Pro Max-ზე და 3 შეთავაზება (2,500 / 2,650 / 2,700 ₾ — დემო)", to: "/account" },
  { email: "dealer@demo.ge", pw: "demo1234", title: "მყიდველი — მოვაჭრე (დადასტურებული)", d: "iDealer Georgia · აკვირდება 16 Pro Max, 17 Pro, 15 Pro", to: "/buyer" },
  { email: "shop@demo.ge", pw: "demo1234", title: "მყიდველი — მაღაზია (დადასტურებული)", d: "MobiCenter Tbilisi", to: "/buyer" },
  { email: "buyer@demo.ge", pw: "demo1234", title: "მყიდველი — კერძო (დაუდასტურებელი)", d: "ირაკლი მ.", to: "/buyer" },
  { email: "admin@demo.ge", pw: "admin1234", title: "ადმინისტრატორი", d: "მომხმარებლები, განცხადებები, შეთავაზებები, სტატისტიკა", to: "/admin" },
];

export default function DemoPage() {
  const router = useRouter();
  const toast = useToast();
  const { user } = useSession();
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="text-3xl font-bold tracking-tight">დემო ანგარიშები</h1>
      <p className="mt-2 text-ink-soft">სწრაფი შესვლა სხვადასხვა როლით. ყველა მონაცემი სატესტოა და ინახება შენს ბრაუზერში. {user && <>ამჟამად შესული ხარ: <b>{user.email}</b></>}</p>
      <div className="mt-8 space-y-3">
        {ACCOUNTS.map((a) => (
          <button key={a.email} onClick={async () => { const r = await login(a.email, a.pw); if (r.ok) router.push(a.to); else toast(r.error, "err"); }}
            className="card block w-full p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lift">
            <div className="font-semibold">{a.title}</div>
            <div className="text-sm text-ink-soft">{a.d}</div>
            <div className="mt-1 font-mono text-xs text-ink-mute">{a.email} · {a.pw}</div>
          </button>
        ))}
      </div>
      <button className="btn btn-secondary mt-8" onClick={() => { if (confirm("დემო მონაცემები დაბრუნდეს საწყის მდგომარეობაში?")) { resetDemo(); toast("დემო მონაცემები განახლდა"); } }}>↺ დემო მონაცემების გადატვირთვა</button>
    </div>
  );
}
