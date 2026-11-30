"use client";

import { useEffect } from "react";

/** Drops ?billing=… after the notice was shown, so a reload or bookmark does not repeat it. */
export function CleanBillingParam() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("billing")) return;
    url.searchParams.delete("billing");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);
  return null;
}
