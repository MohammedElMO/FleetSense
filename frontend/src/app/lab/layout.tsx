"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/design-system";
import Link from "next/link";
import { api, type User } from "@/lib/session";

export default function LabLayout({ children }: { children: ReactNode }) {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    api<User>("me").then(user => {
      if (user.role === "CUSTOMER") location.replace("/");
      else setAllowed(true);
    }).catch(() => location.replace("/"));
  }, []);
  if (!allowed) return <p className="p-8">Checking access…</p>;
  return <><Link className="block bg-slate-900 px-6 py-2 text-sm text-white" href="/">← Rental workspace</Link>
    <AppShell>{children}</AppShell></>;
}
