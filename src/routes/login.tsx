import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/pawsos-auth";
import { redirectIfAuthenticated } from "@/lib/auth-guard";

export const Route = createFileRoute("/login")({
  beforeLoad: redirectIfAuthenticated(),
  head: () => ({ meta: [
    { title: "Log in | PawSOS" },
    { name: "description", content: "Log in to follow reports and coordinate street animal care with PawSOS." },
    { property: "og:title", content: "Log in to PawSOS" },
    { property: "og:description", content: "Return to your neighborhood’s rescue network." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: LoginPage,
});

function LoginPage() { return <AuthPage mode="login" />; }