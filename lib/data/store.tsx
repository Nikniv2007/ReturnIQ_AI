"use client";

/**
 * Client-side dataset store. Backs every interactive Part 2 module.
 *
 * - Initializes from the deterministic demoDataset (identical on server &
 *   client → no hydration mismatch).
 * - Hydrates from localStorage in an effect after mount (import/reset persist).
 * - Exposes the dataset, editable company settings, import, and reset.
 *
 * Supabase-ready: swap the persistence effect for a backend later; the module
 * code only depends on the hook surface.
 */

import * as React from "react";
import type { Company, ReturnIQDataset } from "@/lib/types";
import { demoDataset } from "@/lib/data/demoData";

const DATASET_KEY = "returniq:dataset:v1";
const SETTINGS_KEY = "returniq:settings:v1";

export interface DatasetContextValue {
  data: ReturnIQDataset;
  settings: Company;
  hydrated: boolean;
  /** Merge/replace entities from an import; pass only the arrays you have. */
  importEntities: (partial: Partial<ReturnIQDataset>, mode: "replace" | "append") => void;
  updateSettings: (patch: Partial<Company>) => void;
  resetDemo: () => void;
  /** True when the current data differs from the pristine demo dataset. */
  isModified: boolean;
}

const DatasetContext = React.createContext<DatasetContextValue | null>(null);

function cloneDemo(): ReturnIQDataset {
  // Structured clone keeps the store mutations from leaking into the module-level
  // demoDataset singleton.
  return JSON.parse(JSON.stringify(demoDataset)) as ReturnIQDataset;
}

export function DatasetProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<ReturnIQDataset>(() => demoDataset);
  const [settings, setSettings] = React.useState<Company>(() => demoDataset.company);
  const [hydrated, setHydrated] = React.useState(false);
  const [isModified, setIsModified] = React.useState(false);

  // Hydrate from localStorage after mount (avoids SSR hydration mismatch).
  React.useEffect(() => {
    try {
      const rawData = window.localStorage.getItem(DATASET_KEY);
      if (rawData) {
        setData(JSON.parse(rawData));
        setIsModified(true);
      }
      const rawSettings = window.localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) setSettings(JSON.parse(rawSettings));
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  const persistData = React.useCallback((next: ReturnIQDataset) => {
    try {
      window.localStorage.setItem(DATASET_KEY, JSON.stringify(next));
    } catch {
      /* storage full / unavailable — stay in memory */
    }
  }, []);

  const importEntities = React.useCallback(
    (partial: Partial<ReturnIQDataset>, mode: "replace" | "append") => {
      setData((prev) => {
        const next: ReturnIQDataset = { ...prev };
        (Object.keys(partial) as (keyof ReturnIQDataset)[]).forEach((key) => {
          const incoming = partial[key];
          if (!incoming) return;
          if (key === "company") {
            next.company = incoming as Company;
            return;
          }
          const arr = incoming as unknown[];
          if (mode === "replace") {
            (next[key] as unknown[]) = arr;
          } else {
            (next[key] as unknown[]) = [...(prev[key] as unknown[]), ...arr];
          }
        });
        persistData(next);
        return next;
      });
      setIsModified(true);
    },
    [persistData],
  );

  const updateSettings = React.useCallback((patch: Partial<Company>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch, updatedAt: prev.updatedAt };
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    setData((prev) => {
      const next = { ...prev, company: { ...prev.company, ...patch } };
      persistData(next);
      return next;
    });
  }, [persistData]);

  const resetDemo = React.useCallback(() => {
    const fresh = cloneDemo();
    setData(fresh);
    setSettings(fresh.company);
    setIsModified(false);
    try {
      window.localStorage.removeItem(DATASET_KEY);
      window.localStorage.removeItem(SETTINGS_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const value: DatasetContextValue = {
    data,
    settings,
    hydrated,
    importEntities,
    updateSettings,
    resetDemo,
    isModified,
  };

  return <DatasetContext.Provider value={value}>{children}</DatasetContext.Provider>;
}

export function useDataset(): DatasetContextValue {
  const ctx = React.useContext(DatasetContext);
  if (!ctx) throw new Error("useDataset must be used within a DatasetProvider");
  return ctx;
}
