"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Legacy route — guarantor loans now live on the Loans page tab. */
export default function GuarantorLoansRedirectPage() {
  const router = useRouter();
  useEffect(() => { router.replace("/account/loans?tab=guarantor"); }, [router]);
  return null;
}
