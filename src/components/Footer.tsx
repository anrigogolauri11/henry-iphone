import Link from "@/shims/link";

export function Footer() {
  return (
    <footer className="bg-[#0b0b0c] text-white">
      <div className="container-x grid gap-8 py-12 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <div className="text-lg font-bold">iPhone<span className="text-brand-400">Market</span> Georgia</div>
          <p className="mt-2 max-w-sm text-sm text-white/55">iPhone-ების სწრაფი, ანონიმური და უსაფრთხო ყიდვა-გაყიდვა. შეთავაზებები რეალური მყიდველებისგან — ზედმეტი ვაჭრობის გარეშე.</p>
        </div>
        <div className="text-sm">
          <div className="mb-2 font-semibold">პლატფორმა</div>
          <ul className="space-y-1.5 text-white/55">
            <li><Link href="/sell" className="hover:text-white">გაყიდე iPhone</Link></li>
            <li><Link href="/browse" className="hover:text-white">დაათვალიერე</Link></li>
            <li><Link href="/valuation" className="hover:text-white">რამდენად ღირს ჩემი iPhone?</Link></li>
            <li><Link href="/auth?mode=register&role=buyer" className="hover:text-white">გახდი მყიდველი</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="mb-2 font-semibold">დემო რეჟიმი</div>
          <p className="text-white/55">ყველა ფასი და მომხმარებელი სატესტოა. რეალური გადახდები გამორთულია.</p>
          <Link href="/demo" className="mt-2 inline-block font-medium text-brand-400 hover:underline">დემო ანგარიშები →</Link>
        </div>
      </div>
    </footer>
  );
}
