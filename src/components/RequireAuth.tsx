"use client";
import Link from "@/shims/link";
import { useSession } from "@/lib/store";
import type { Role, User } from "@/lib/types";
import { Skeleton } from "./ui";

export function RequireAuth({ roles, children }: { roles?: Role[]; children: (u: User) => React.ReactNode }) {
  const { user, ready } = useSession();
  if (!ready) return <Skeleton />;
  if (!user) return (
    <div className="container-x py-20 text-center">
      <h1 className="text-2xl font-bold">საჭიროა ავტორიზაცია</h1>
      <p className="mt-2 text-ink-soft">გვერდის სანახავად შედი ანგარიშში.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/auth" className="btn btn-primary">შესვლა</Link><Link href="/demo" className="btn btn-secondary">დემო ანგარიშები</Link></div>
    </div>
  );
  if (roles && !roles.includes(user.role)) return (
    <div className="container-x py-20 text-center">
      <h1 className="text-2xl font-bold">წვდომა შეზღუდულია</h1>
      <p className="mt-2 text-ink-soft">ეს გვერდი შენი ანგარიშის ტიპისთვის არ არის განკუთვნილი.</p>
      <Link href="/" className="btn btn-secondary mt-6">მთავარზე დაბრუნება</Link>
    </div>
  );
  return <>{children(user)}</>;
}
