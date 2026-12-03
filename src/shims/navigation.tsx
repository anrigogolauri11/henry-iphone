import { createContext, useContext, useEffect, useState } from "react";
export const ParamsCtx = createContext<Record<string, string>>({});
const read = () => {
  const raw = (location.hash || "#/").slice(1) || "/";
  const [path, q = ""] = raw.split("?");
  return { path: path || "/", q };
};
function useHash() {
  const [s, set] = useState(read());
  useEffect(() => { const f = () => set(read()); window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, []);
  return s;
}
export const usePathname = () => useHash().path;
export const useSearchParams = () => new URLSearchParams(useHash().q);
export const useParams = <T = Record<string, string>,>() => useContext(ParamsCtx) as unknown as T;
export const useRouter = () => ({
  push: (h: string) => { location.hash = h; },
  replace: (h: string) => { location.replace("#" + h); },
  back: () => history.back(),
});
