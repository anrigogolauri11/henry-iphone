"use client";
import { useSyncExternalStore } from "react";
import type { DB } from "./types";
import { emptyDB, seedDB } from "./seed";

/**
 * DEMO მონაცემთა საცავი (localStorage). UI კითხულობს მხოლოდ `useDB()`-ით,
 * ხოლო წერს მხოლოდ `lib/repo.ts`-ის ფუნქციებით — Supabase-ზე გადასასვლელად
 * საკმარისია ეს ორი ფენა ჩანაცვლდეს (იხ. README და supabase/schema.sql).
 */
const KEY = "ipm_demo_v2";
const SERVER: { db: DB; ready: boolean } = { db: emptyDB(), ready: false };
let snapshot = SERVER;
const listeners = new Set<() => void>();
let hydrated = false;

function emit() { listeners.forEach((l) => l()); }

export function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  let db: DB | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) db = JSON.parse(raw) as DB;
  } catch { /* ignore */ }
  if (!db || !db.users) { db = seedDB(); persist(db); }
  snapshot = { db, ready: true };
  emit();
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue) { snapshot = { db: JSON.parse(e.newValue), ready: true }; emit(); }
  });
}

function persist(db: DB) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch { /* quota exceeded: photos too large */ }
}

export function getDB(): DB { return snapshot.db; }

export function mutate<T>(fn: (db: DB) => T): T {
  const db: DB = structuredClone(snapshot.db);
  const result = fn(db);
  snapshot = { db, ready: true };
  persist(db);
  emit();
  return result;
}

export function resetDemo() {
  const db = seedDB();
  snapshot = { db, ready: true };
  persist(db);
  emit();
}

export function useStore() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => snapshot,
    () => SERVER,
  );
}

export function useDB() { return useStore().db; }

export function useSession() {
  const { db, ready } = useStore();
  const user = db.users.find((u) => u.id === db.sessionUserId && !u.blocked) ?? null;
  return { user, ready, db };
}
