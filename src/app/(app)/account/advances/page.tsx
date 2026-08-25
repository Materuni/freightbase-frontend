"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Legacy route — advances now live on the Salaries page tab. */
export default function AdvancesRedirectPage() {
  const router = useRouter();
  useEffect(() => { router.replace("/account/salaries?tab=advances"); }, [router]);
  return null;
}
