"use client";

import { useEffect, useState } from "react";

export type SectorState<Data> = { kind: "loading" } | { kind: "error" } | { kind: "done"; data: Data };

export function useSectorData<Data>(path: string) {
  const [state, setState] = useState<SectorState<Data>>({ kind: "loading" });
  useEffect(() => {
    let active = true;
    fetch(path)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((data: Data) => active && setState({ kind: "done", data }))
      .catch(() => active && setState({ kind: "error" }));
    return () => {
      active = false;
    };
  }, [path]);
  return state;
}
