"use client";
// Signed-in people don't need the landing page: parents go to their dashboard,
// kids to their XP page. Links to /#faq or /#line-contact still open the page.
// HOME_REDIRECT_JS does the same before the page is drawn, so it never flashes up.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/components/AuthContext";
import { getKidSession } from "@/lib/kid-mode";

export default function SignedInHomeRedirect() {
  const { user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!user || window.location.hash) return;
    router.replace(getKidSession() ? "/progress" : "/dashboard");
  }, [user, router]);
  return null;
}
