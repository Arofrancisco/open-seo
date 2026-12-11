import { env } from "cloudflare:workers";
import { z } from "zod";

/** El BCE publica sus tipos de referencia una vez por día laborable. */
const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000;
const KV_KEY = "exchange-rates:usd-eur";
/** Frankfurter sirve los tipos de referencia del BCE en JSON, sin clave. */
const RATES_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR";

const ratesSchema = z.object({ EUR: z.number().positive() });
const storedRatesSchema = z.object({
  rates: ratesSchema,
  fetchedAt: z.number(),
});

/** Euros que compra un dólar estadounidense. */
type RatesPerUsd = z.infer<typeof ratesSchema>;

async function fetchRatesPerUsd(): Promise<RatesPerUsd> {
  const response = await fetch(RATES_URL);
  if (!response.ok) {
    throw new Error(`Exchange rate request failed: ${response.status}`);
  }
  return z.object({ rates: ratesSchema }).parse(await response.json()).rates;
}

/**
 * El último tipo de referencia del BCE frente al dólar. El último valor
 * queda guardado: si la fuente cae, se sigue usando el del día anterior en
 * vez de romper todas las pantallas que muestran el CPC en euros.
 * (Portado de every-app/open-seo, recortado a EUR.)
 */
export async function getRatesPerUsd(): Promise<RatesPerUsd> {
  const stored = storedRatesSchema.safeParse(
    await env.KV.get(KV_KEY, { type: "json" }),
  );
  if (stored.success) {
    // Una fecha de obtención en el futuro solo puede venir de una escritura
    // errónea: se vuelve a pedir en vez de fiarse hasta que llegue esa hora.
    const age = Date.now() - stored.data.fetchedAt;
    if (age >= 0 && age < REFRESH_AFTER_MS) return stored.data.rates;
  }

  let rates: RatesPerUsd;
  try {
    rates = await fetchRatesPerUsd();
  } catch (error) {
    if (!stored.success) throw error;
    console.error("Refreshing the exchange rates failed", { error });
    return stored.data.rates;
  }
  // Varias peticiones refrescando a la vez pueden chocar con el límite de
  // una escritura por segundo por clave de KV; el tipo obtenido sigue valiendo.
  await env.KV.put(
    KV_KEY,
    JSON.stringify({ rates, fetchedAt: Date.now() }),
  ).catch((error: unknown) =>
    console.error("Storing the exchange rates failed", { error }),
  );
  return rates;
}
