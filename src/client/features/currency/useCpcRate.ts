import { queryOptions, useQuery } from "@tanstack/react-query";
import { getCpcRate } from "@/serverFunctions/currency";

export const cpcRateQueryOptions = () =>
  queryOptions({
    queryKey: ["cpc-rate"],
    queryFn: () => getCpcRate(),
    // El BCE publica una vez al día; el servidor ya cachea 12 h.
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });

/** Euros por dólar, o null mientras carga o si no hay tipo (se ve en USD). */
export function useCpcRate(): number | null {
  const query = useQuery(cpcRateQueryOptions());
  return query.data?.perUsd ?? null;
}
