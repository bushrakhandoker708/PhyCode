import { useCallback, useEffect, useRef, useState } from "react";
import { reconnect } from "@/firebase/firebase";
import { DeadlineError, withDeadline } from "@/lib/deadline";

export type LoadStatus = "initial" | "loading" | "ready" | "empty" | "error" | "offline" | "timeout";

export const LOAD_DEADLINE_MS = 9000;

interface LoadState<T> {
  status: LoadStatus;
  data: T[];
  code?: string;
}

/**
 * Loads a list once per visit and again only on retry, or when a lost connection returns.
 * Data that already arrived stays on screen while a new request runs, or if it fails.
 * `load` must keep the same identity between renders. Pass null when there is no service to ask.
 */
export function useLoad<T>(load: (() => Promise<T[]>) | null) {
  const [state, setState] = useState<LoadState<T>>({ status: "initial", data: [] });
  const request = useRef(0);

  const run = useCallback(async (again: boolean) => {
    const id = ++request.current;
    const finish = (status: LoadStatus, code?: string, data?: T[]) => {
      // An older request, or one from a page that closed, must not change the screen.
      if (id === request.current) setState((prev) => ({ status, code, data: data ?? prev.data }));
    };
    if (!load) return finish("error", "not-configured");
    if (!navigator.onLine) return finish("offline");
    finish("loading");
    try {
      const data = await withDeadline(again ? reconnect().then(load) : load(), LOAD_DEADLINE_MS);
      finish(data.length ? "ready" : "empty", undefined, data);
    } catch (error) {
      const code = String((error as { code?: unknown })?.code ?? "unknown").replace(/^firestore\//, "");
      if (process.env.NODE_ENV !== "production") console.info(`Load failed: ${code}`);
      finish(error instanceof DeadlineError ? "timeout" : navigator.onLine ? "error" : "offline", code);
    }
  }, [load]);

  useEffect(() => {
    const latest = request;
    run(false);
    return () => {
      latest.current++;
    };
  }, [run]);

  const retry = useCallback(() => run(true), [run]);
  const offline = state.status === "offline";
  useEffect(() => {
    if (!offline) return;
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [offline, retry]);

  return { ...state, retry };
}

/** Text for each failed state. Null when nothing failed. */
export function describeLoad(status: LoadStatus, code: string | undefined, what: string): { title: string; text: string } | null {
  if (status === "offline") return { title: "You are offline", text: `We will load ${what} as soon as your connection returns.` };
  if (status === "timeout") return { title: `Unable to load ${what}`, text: "The server took too long to answer. Please retry." };
  if (status !== "error") return null;
  if (code === "not-configured")
    return { title: `${what[0].toUpperCase()}${what.slice(1)} are not connected`, text: "This copy of PhyCode has no working database settings." };
  if (code === "permission-denied") return { title: `Unable to load ${what}`, text: "The server refused this request. This is a problem on our side." };
  return { title: `Unable to load ${what}`, text: "We could not reach the server. Please retry." };
}
