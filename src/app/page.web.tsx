// ─── Artecks Academy — homepage for visitors ─────────────────────────────────
// Signed-in people are sent to their dashboard before this page is drawn.

import HomePageContent from "@/app/components/HomePageContent";
import SignedInHomeRedirect from "@/app/components/SignedInHomeRedirect";
import { HOME_REDIRECT_JS } from "@/lib/home-redirect";

export default function HomePage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: HOME_REDIRECT_JS }} />
      <SignedInHomeRedirect />
      <HomePageContent />
    </>
  );
}
