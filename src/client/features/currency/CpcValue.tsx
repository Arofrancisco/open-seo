import { formatCpc } from "@/client/lib/money";
import { useCpcRate } from "./useCpcRate";

/** Un CPC guardado en USD, escrito en euros. */
export function CpcValue({ usd }: { usd: number | null | undefined }) {
  return <>{formatCpc(usd, useCpcRate())}</>;
}
