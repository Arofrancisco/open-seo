import { useQuery } from "@tanstack/react-query";
import { sort } from "remeda";
import { autumnSeoDataCreditsToUsd } from "@/shared/billing";
import type { BillingUsageEvent } from "@/serverFunctions/billing";
import { getProjects } from "@/serverFunctions/projects";
import { useBillingUsageEvents } from "./BillingFeatureBreakdown";

type BillingProjectBreakdownRow = {
  label: string;
  usd: number;
};

const NO_PROJECT_LABEL = "Sin proyecto";
const UNKNOWN_PROJECT_LABEL = "Proyecto archivado o eliminado";

function projectIdFromEvent(event: BillingUsageEvent): string | null {
  const properties = event.properties;
  if (typeof properties !== "object" || properties === null) return null;
  const projectId =
    "projectId" in properties
      ? properties.projectId
      : "project_id" in properties
        ? properties.project_id
        : null;
  return typeof projectId === "string" && projectId.length > 0
    ? projectId
    : null;
}

/**
 * Agrupa el uso por proyecto (= cliente). Los eventos anteriores a que se
 * registrase el proyecto, o los que no pertenecen a ninguno (consultas de la
 * organización), caen en «Sin proyecto».
 */
export function getBillingProjectBreakdownRows(
  events: BillingUsageEvent[],
  projectNames: ReadonlyMap<string, string>,
): BillingProjectBreakdownRow[] {
  const creditsByLabel = new Map<string, number>();

  for (const event of events) {
    const projectId = projectIdFromEvent(event);
    const label = projectId
      ? (projectNames.get(projectId) ?? UNKNOWN_PROJECT_LABEL)
      : NO_PROJECT_LABEL;
    creditsByLabel.set(label, (creditsByLabel.get(label) ?? 0) + event.value);
  }

  return sort(
    [...creditsByLabel.entries()]
      .map(([label, credits]) => ({
        label,
        usd: autumnSeoDataCreditsToUsd(credits),
      }))
      .filter((row) => row.usd > 0),
    (a, b) => b.usd - a.usd,
  );
}

export function BillingProjectBreakdown() {
  const eventsQuery = useBillingUsageEvents();
  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects(),
    staleTime: 60_000,
  });

  const projectNames = new Map(
    (projectsQuery.data ?? []).map((project) => [project.id, project.name]),
  );
  const rows = getBillingProjectBreakdownRows(
    eventsQuery.data ?? [],
    projectNames,
  );
  const total = rows.reduce((sum, row) => sum + row.usd, 0);
  const loading = eventsQuery.isLoading || projectsQuery.isLoading;

  return (
    <div className="rounded-lg border border-base-300 bg-base-100 p-4 space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-semibold">Uso por proyecto</span>
        <span className="text-xs text-base-content/50">Últimos 30 días</span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-4 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="text-sm text-base-content/40">
          Todavía no hay uso registrado
        </div>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((row) => (
            <li key={row.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span>{row.label}</span>
                <span className="tabular-nums text-base-content/70">
                  ${row.usd.toFixed(2)}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-base-200">
                <div
                  className="h-full rounded-full bg-[#7c3aed]"
                  style={{ width: `${(row.usd / total) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
