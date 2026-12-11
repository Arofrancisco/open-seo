import { createServerFn } from "@tanstack/react-start";
import { getRatesPerUsd } from "@/server/lib/exchange-rate";
import { requireAuthenticatedContext } from "@/serverFunctions/middleware";

/** Euros por dólar, para mostrar en euros el CPC (que se guarda en USD). */
export const getCpcRate = createServerFn({ method: "GET" })
  .middleware(requireAuthenticatedContext)
  .handler(async () => {
    const { EUR } = await getRatesPerUsd();
    return { perUsd: EUR };
  });
