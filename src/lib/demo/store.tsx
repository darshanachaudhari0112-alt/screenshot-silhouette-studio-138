/** Phase 1 demo store: sample data kept in this browser only. Replaced by a real backend in Phase 2. */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { seed } from "./seed";
import type { Database, User } from "./types";

const STORAGE_KEY = "jcc-demo-v1";

type State = { db: Database; userId: string | null };
export type LogEntry = { action: string; entity: string; detail?: string };

type DemoContextValue = {
  db: Database;
  user: User | null;
  ready: boolean;
  /** Change the sample data. A log entry adds an audit record. */
  update: (mutate: (draft: Database) => void, log?: LogEntry) => void;
  signIn: (userId: string) => void;
  signOut: () => void;
  reset: () => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);

export const today = () => new Date().toISOString().slice(0, 10);

export function nextId(items: { id: string }[], prefix: string, width = 3) {
  const highest = items.reduce((max, item) => {
    const n = item.id.startsWith(prefix) ? Number(item.id.slice(prefix.length)) : 0;
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(width, "0")}`;
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => ({ db: seed(), userId: null }));
  const [ready, setReady] = useState(false);
  const current = useRef(state);

  const commit = useCallback((next: State) => {
    current.current = next;
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be blocked; the demo still works until the page is closed.
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as State;
        current.current = parsed;
        setState(parsed);
      }
    } catch {
      // Ignore unreadable saved data and start from the sample data.
    }
    setReady(true);
  }, []);

  const user = state.db.users.find((u) => u.id === state.userId) ?? null;

  const value: DemoContextValue = {
    db: state.db,
    user,
    ready,
    update: (mutate, log) => {
      const db = structuredClone(current.current.db);
      mutate(db);
      if (log) {
        const actor = db.users.find((u) => u.id === current.current.userId);
        db.audit.unshift({
          id: `A-${Date.now()}-${db.audit.length}`,
          at: new Date().toISOString().slice(0, 16).replace("T", " "),
          actor: actor?.name ?? "Visitor",
          role: actor?.role ?? "public",
          action: log.action,
          entity: log.entity,
          detail: log.detail ?? "",
        });
      }
      commit({ ...current.current, db });
    },
    signIn: (userId) => {
      const db = structuredClone(current.current.db);
      const account = db.users.find((u) => u.id === userId);
      if (account) {
        db.audit.unshift({
          id: `A-${Date.now()}-${db.audit.length}`,
          at: new Date().toISOString().slice(0, 16).replace("T", " "),
          actor: account.name,
          role: account.role,
          action: "Signed in",
          entity: userId,
          detail: "",
        });
      }
      commit({ db, userId });
    },
    signOut: () => commit({ ...current.current, userId: null }),
    reset: () => commit({ db: seed(), userId: null }),
  };

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used inside DemoProvider");
  return context;
}

export function orgName(db: Database, id: string) {
  return db.orgs.find((o) => o.id === id)?.legalName ?? "Unknown organisation";
}
