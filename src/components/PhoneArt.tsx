import { colorHex } from "@/lib/catalog";

/** ილუსტრაცია, როცა ფოტო არ არის ატვირთული (არა რეალური ფოტო) */
export function PhoneArt({ model, color, className = "" }: { model: string; color: string; className?: string }) {
  const hex = colorHex(model, color);
  return (
    <svg viewBox="0 0 120 240" className={className} aria-hidden>
      <defs>
        <linearGradient id={`g-${model}-${color}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hex} /><stop offset="1" stopColor={hex} stopOpacity=".72" />
        </linearGradient>
      </defs>
      <rect x="6" y="4" width="108" height="232" rx="24" fill={`url(#g-${model}-${color})`} stroke="rgba(0,0,0,.18)" strokeWidth="1.5" />
      <rect x="12" y="10" width="96" height="220" rx="19" fill="#0b0b0d" />
      <rect x="44" y="17" width="32" height="9" rx="4.5" fill="#000" />
      <circle cx="60" cy="125" r="36" fill="#22a85a" opacity=".16" />
      <text x="60" y="140" textAnchor="middle" fontSize="44" fontWeight="700" fill="#22a85a" fontFamily="sans-serif">₾</text>
      <rect x="40" y="222" width="40" height="3" rx="1.5" fill="rgba(255,255,255,.5)" />
    </svg>
  );
}
