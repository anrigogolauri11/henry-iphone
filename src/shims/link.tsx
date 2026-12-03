import React from "react";
export default function Link({ href, children, ...rest }: any) {
  const h = typeof href === "string" ? href : "/";
  const anchor = h.startsWith("/#") ? h.slice(2) : null;
  if (anchor) return <a href="#/" onClick={(e) => { e.preventDefault(); const go = () => document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth" }); if (!location.hash || location.hash === "#/") go(); else { location.hash = "/"; setTimeout(go, 120); } }} {...rest}>{children}</a>;
  return <a href={"#" + h} {...rest}>{children}</a>;
}
