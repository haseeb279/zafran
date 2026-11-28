"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCart } from "./cart";

/** Landing target of a table QR code: remembers the table, then opens the menu. */
export function SetTable({ token, label, branchId, to }: { token: string; label: string; branchId: string; to: string }) {
  const setTable = useCart((s) => s.setTable);
  const router = useRouter();
  useEffect(() => {
    setTable({ token, label, branchId, at: Date.now() });
    router.replace(to);
  }, [token, label, branchId, to, setTable, router]);
  return null;
}
