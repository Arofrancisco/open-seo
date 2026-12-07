import { env } from "cloudflare:workers";
import { AppError } from "@/server/lib/errors";
import {
  getOptionalEnvValue,
  isHostedServerAuthMode,
} from "@/server/lib/runtime-env";

// Tope diario de consultas de IA (Brand Lookup) por organización. Cada consulta
// que no sale de la caché cuesta ~0,62 $ a DataForSEO (6 llamadas de LLM
// Mentions), así que el saldo de créditos solo no protege frente a un uso
// repetido. Mismo patrón que invitation-send-limit.ts: contador en KV con
// ventana por día UTC; las escrituras de KV compiten bajo concurrencia, así que
// es un freno de abuso, no una cuota exacta.
export const DEFAULT_AI_LOOKUPS_PER_DAY = 5;
const WINDOW_TTL_SECONDS = 60 * 60 * 24;

async function resolveDailyLimit(): Promise<number> {
  const configured = Number(await getOptionalEnvValue("AI_LOOKUPS_PER_DAY"));
  return Number.isInteger(configured) && configured > 0
    ? configured
    : DEFAULT_AI_LOOKUPS_PER_DAY;
}

/**
 * Reserva una consulta de IA del día para la organización. Llamar justo antes de
 * lanzar las llamadas de pago (nunca en un acierto de caché). Solo actúa en modo
 * hosted: quien autoaloja paga DataForSEO directamente.
 */
export async function consumeAiLookupBudget(
  organizationId: string,
): Promise<void> {
  if (!(await isHostedServerAuthMode())) return;

  const limit = await resolveDailyLimit();
  const day = new Date().toISOString().slice(0, 10);
  const key = `ai-lookups:${organizationId}:${day}`;

  const count = Number((await env.KV.get(key)) ?? "0");
  if (count >= limit) {
    throw new AppError(
      "AI_LOOKUP_DAILY_LIMIT",
      `This organization has used its ${limit} daily AI lookups.`,
    );
  }
  await env.KV.put(key, String(count + 1), {
    expirationTtl: WINDOW_TTL_SECONDS,
  });
}
