"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoyaltyAutomationPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin/loyalty/system-tenure");
  }, [router]);

  return null;
}