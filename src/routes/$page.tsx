import { createFileRoute, notFound } from "@tanstack/react-router";
import { Workspace } from "@/features/connect/shell";
import { Management } from "@/features/connect/management";
import { Dashboard } from "@/features/connect/dashboard";
import {
  Calls,
  FollowUps,
  Telephony,
  Permissions,
  Recordings,
} from "@/features/connect/operations";
import { pages, pageTitles, type Page } from "@/features/connect/model";
export const Route = createFileRoute("/$page")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" ? { q: search["q"] } : {},
  beforeLoad: ({ params }) => {
    if (!pages.includes(params.page as Page)) throw notFound();
  },
  head: ({ params }) => {
    const title = pageTitles[params.page as Page] ?? "Workspace";
    return {
      meta: [
        { title: `${title} | MY CONNECT` },
        {
          name: "description",
          content: `Manage ${title.toLowerCase()} in your MY CONNECT enterprise workspace.`,
        },
        { property: "og:title", content: `${title} | MY CONNECT` },
        {
          property: "og:description",
          content: `Manage ${title.toLowerCase()} across your connected organization.`,
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: WorkspacePage,
});
function WorkspacePage() {
  const { page } = Route.useParams();
  const { q = "" } = Route.useSearch();
  const p = page as Page;
  return (
    <Workspace page={p}>
      {p === "branches" || p === "employees" || p === "teams" || p === "leads" ? (
        <Management entity={p} search={q} />
      ) : p === "crm" ? (
        <Management entity="leads" crm search={q} />
      ) : p === "calls" ? (
        <Calls key={q} search={q} />
      ) : p === "follow-ups" ? (
        <FollowUps />
      ) : p === "analytics" ? (
        <Dashboard analytics />
      ) : p === "telephony" ? (
        <Telephony />
      ) : p === "permissions" ? (
        <Permissions />
      ) : (
        <Recordings />
      )}
    </Workspace>
  );
}
