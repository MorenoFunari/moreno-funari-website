import type { ReactNode } from "react";

import { oczVisible } from "@/config/ocz";

import { CoBrandBar, OczFooter } from "./co-brand";

/** Co-branded chrome for every OCZ page: the standard site header and menu are not shown here. */
export default function OczLayout({ children }: { children: ReactNode }) {
  if (!oczVisible()) return children;
  return (
    <>
      <CoBrandBar showPending={process.env.VERCEL_ENV !== "production"} />
      {children}
      <OczFooter />
    </>
  );
}
