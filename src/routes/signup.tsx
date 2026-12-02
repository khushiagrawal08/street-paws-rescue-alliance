import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/pawsos-auth";
import { redirectIfAuthenticated } from "@/lib/auth-guard";

type SignupSearch = { intent?: "volunteer" };

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): SignupSearch => ({
    intent: search.intent === "volunteer" ? "volunteer" : undefined,
  }),
  beforeLoad: redirectIfAuthenticated(),
  head: () => ({ meta: [
    { title: "Join PawSOS | Street Animal Rescue Network" },
    { name: "description", content: "Join the PawSOS network as a neighbor, volunteer, or rescue coordinator." },
    { property: "og:title", content: "Join the PawSOS rescue network" },
    { property: "og:description", content: "Show up for street animals with people who care." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SignupPage,
});

function SignupPage() {
  const { intent } = Route.useSearch();
  return <AuthPage mode="signup" initialRole={intent === "volunteer" ? "volunteer" : undefined} />;
}
