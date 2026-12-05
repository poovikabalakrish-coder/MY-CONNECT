import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/features/connect/shell";
import { Dashboard } from "@/features/connect/dashboard";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Organization overview | MY CONNECT" },
      {
        name: "description",
        content:
          "Monitor your organization, branches, employees, leads and calling performance in MY CONNECT.",
      },
      { property: "og:title", content: "Organization overview | MY CONNECT" },
      {
        property: "og:description",
        content: "Your organization, people and customer conversations in one connected workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});
function Overview() {
  return (
    <Workspace>
      <Dashboard />
    </Workspace>
  );
}
