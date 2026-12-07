import { Link } from "@tanstack/react-router";
import { Package } from "lucide-react";
import { CopyButton } from "./SetupControls";

export const AGENT_SETUP_DESCRIPTION =
  "Pega este prompt en tu agente para que configure PlanetaSEO por ti.";

export function AgentSetupPanel({
  prompt,
  onCopy,
}: {
  prompt: string;
  onCopy?: () => void;
}) {
  return (
    <>
      <div className="rounded-xl border border-base-300 bg-base-200/25 p-5">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-base-300 bg-base-100">
            <Package className="size-5 text-base-content/70" />
          </span>
          <div>
            <p className="text-sm font-medium">Plugin de PlanetaSEO</p>
            <p className="mt-1 text-xs text-base-content/55">
              Conexión MCP + skills de SEO
            </p>
          </div>
        </div>
        <div className="[&>button]:h-11 [&>button]:w-full [&>button]:gap-2 [&>button]:text-sm">
          <CopyButton
            primary
            value={prompt}
            label="Copiar prompt de configuración"
            successMessage="Prompt de configuración copiado"
            onCopy={onCopy}
          />
        </div>
      </div>
      <div className="mt-4 text-center">
        <Link
          to="/ai"
          hash="conexion-manual"
          className="text-xs text-base-content/60 underline decoration-base-content/25 underline-offset-4 hover:text-base-content"
        >
          Conexión manual
        </Link>
      </div>
    </>
  );
}
