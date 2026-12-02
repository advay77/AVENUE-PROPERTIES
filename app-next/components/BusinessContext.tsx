"use client";

import { createContext, useContext, type ReactNode } from "react";
import { business as defaults, type Business } from "@/lib/site";

const Ctx = createContext<Business>(defaults);

export function BusinessProvider({ value, children }: { value: Business; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Live contact details (phone, WhatsApp, address, hours) as set in the admin panel. */
export function useBusiness() {
  return useContext(Ctx);
}
