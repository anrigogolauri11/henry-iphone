"use client";
import { useMemo, useState } from "react";
import { useRouter } from "@/shims/navigation";
import { useStore } from "@/lib/store";
import { MODELS } from "@/lib/catalog";
import { Pick, StepFrame } from "@/components/Steps";

const BUDGETS: { t: string; min?: number; max?: number }[] = [
  { t: "500 ₾-მდე", max: 500 },
  { t: "500 – 1,000 ₾", min: 500, max: 1000 },
  { t: "1,000 – 1,500 ₾", min: 1000, max: 1500 },
  { t: "1,500 – 2,500 ₾", min: 1500, max: 2500 },
  { t: "2,500 ₾-ზე მეტი", min: 2500 },
  { t: "ნებისმიერი ფასი" },
];

export default function BuyPage() {
  const { db } = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [ser, setSer] = useState<number | null>(null);
  const [model, setModel] = useState<string>("");
  const series = [...new Set(MODELS.map((m) => m.series))].reverse();

  const active = useMemo(() => db.listings.filter((l) => l.status === "active"), [db]);
  const count = (pred: (l: (typeof active)[number]) => boolean) => active.filter(pred).length;
  const seriesOf = (id: string) => MODELS.find((m) => m.id === id)?.series;

  const finish = (b: (typeof BUDGETS)[number]) => {
    const q = new URLSearchParams();
    if (model) q.set("model", model); else if (ser) q.set("series", String(ser));
    if (b.min) q.set("min", String(b.min));
    if (b.max) q.set("max", String(b.max));
    router.push(`/browse?${q.toString()}`);
  };

  if (step === 0) return (
    <StepFrame step={0} total={3} title="რომელი iPhone გინდა?" hint="აირჩიე სერია">
      <div className="grid grid-cols-2 gap-2.5">
        {series.map((s) => <Pick key={s} title={`iPhone ${s}`} sub={`${count((l) => seriesOf(l.model) === s)} განცხადება`} onClick={() => { setSer(s); setModel(""); setStep(1); }} />)}
        <Pick title="ნებისმიერი" sub={`${active.length} განცხადება`} onClick={() => { setSer(null); setModel(""); setStep(2); }} />
      </div>
    </StepFrame>
  );
  if (step === 1) return (
    <StepFrame step={1} total={3} title="მოდელი" onBack={() => setStep(0)}>
      <div className="grid gap-2.5">
        <Pick title={`ყველა iPhone ${ser}`} sub={`${count((l) => seriesOf(l.model) === ser)} განცხადება`} onClick={() => { setModel(""); setStep(2); }} />
        {MODELS.filter((m) => m.series === ser).map((m) => <Pick key={m.id} title={m.name} sub={`${count((l) => l.model === m.id)} განცხადება`} onClick={() => { setModel(m.id); setStep(2); }} />)}
      </div>
    </StepFrame>
  );
  return (
    <StepFrame step={2} total={3} title="რამდენის დახარჯვა გინდა?" onBack={() => setStep(ser ? 1 : 0)}>
      <div className="grid gap-2.5">{BUDGETS.map((b) => <Pick key={b.t} title={b.t} onClick={() => finish(b)} />)}</div>
    </StepFrame>
  );
}
