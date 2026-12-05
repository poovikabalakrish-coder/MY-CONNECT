import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/features/connect/login";
export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in | MY CONNECT" },
      { name: "description", content: "Sign in to your MY CONNECT enterprise workspace." },
      { property: "og:title", content: "Sign in | MY CONNECT" },
      {
        property: "og:description",
        content: "Secure access to your organization and customer relationships.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});
