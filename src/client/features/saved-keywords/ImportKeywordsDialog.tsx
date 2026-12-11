import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/client/components/Modal";
import {
  refreshSavedKeywordMetrics,
  saveKeywords,
} from "@/serverFunctions/keywords";

/** saveKeywords admite como máximo este número de keywords por llamada. */
const SAVE_CHUNK_SIZE = 500;

/** Botón y diálogo «Importar keywords» de la página de Saved Keywords. */
export function ImportKeywordsButton({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const importMutation = useMutation({
    mutationFn: async (input: {
      keywords: string[];
      tag: string | null;
      fetchStats: boolean;
    }) => {
      const savedKeywordIds: string[] = [];
      for (let i = 0; i < input.keywords.length; i += SAVE_CHUNK_SIZE) {
        const result = await saveKeywords({
          data: {
            projectId,
            keywords: input.keywords.slice(i, i + SAVE_CHUNK_SIZE),
            tags: input.tag ? [input.tag] : undefined,
          },
        });
        savedKeywordIds.push(...result.savedKeywordIds);
      }
      if (input.fetchStats && savedKeywordIds.length > 0) {
        await refreshSavedKeywordMetrics({
          data: { projectId, savedKeywordIds },
        });
      }
      return savedKeywordIds.length;
    },
    onSuccess: (count) => {
      setOpen(false);
      toast.success(
        `${count} keyword${count === 1 ? " importada" : "s importadas"}`,
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "No se pudo importar la lista",
      );
    },
    // Los bloques ya guardados se quedan guardados si un paso posterior falla,
    // así que se refresca siempre.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["savedKeywords", projectId] }),
  });

  return (
    <>
      <button
        type="button"
        className="btn btn-ghost btn-sm gap-1.5"
        onClick={() => setOpen(true)}
      >
        <Upload className="size-4" />
        Importar keywords
      </button>
      {open ? (
        <ImportKeywordsDialog
          isPending={importMutation.isPending}
          onClose={() => setOpen(false)}
          onImport={(input) => importMutation.mutate(input)}
        />
      ) : null}
    </>
  );
}

/** Máximo de keywords por importación; sus datos se piden en una sola llamada. */
const MAX_IMPORT_KEYWORDS = 2000;

/**
 * Una keyword por línea. Un CSV pegado conserva su primera columna y se
 * ignora una cabecera llamada «keyword».
 */
function parseKeywordList(text: string): string[] {
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const keyword = (line.split(/[,\t;]/)[0] ?? "")
      .trim()
      .replace(/^"(.*)"$/, "$1")
      .trim();
    const key = keyword.toLocaleLowerCase();
    if (!keyword || key === "keyword" || key === "keywords" || seen.has(key))
      continue;
    seen.add(key);
    keywords.push(keyword);
  }
  return keywords;
}

function ImportKeywordsDialog({
  isPending,
  onClose,
  onImport,
}: {
  isPending: boolean;
  onClose: () => void;
  onImport: (input: {
    keywords: string[];
    tag: string | null;
    fetchStats: boolean;
  }) => void;
}) {
  const [text, setText] = useState("");
  const [tag, setTag] = useState("");
  const [fetchStats, setFetchStats] = useState(true);
  const titleId = useId();
  const listId = useId();
  const tagId = useId();
  const statsId = useId();

  const keywords = parseKeywordList(text);
  const tooMany = keywords.length > MAX_IMPORT_KEYWORDS;
  const canImport = !isPending && keywords.length > 0 && !tooMany;

  return (
    <Modal
      maxWidth="max-w-lg"
      labelledBy={titleId}
      onClose={isPending ? undefined : onClose}
    >
      <div className="space-y-1">
        <h2 id={titleId} className="text-lg font-semibold">
          Importar keywords
        </h2>
        <p className="text-sm text-base-content/70">
          Pega una keyword por línea, o un CSV con las keywords en la primera
          columna. Se guardan para el país y el idioma de este proyecto.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor={listId} className="text-sm font-medium">
            Keywords
          </label>
          <textarea
            id={listId}
            rows={8}
            className="textarea textarea-bordered w-full"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={"zapatillas de running\nzapatillas para pie plano"}
          />
          <p
            className={
              tooMany ? "text-xs text-error" : "text-xs text-base-content/60"
            }
          >
            {tooMany
              ? `${keywords.length.toLocaleString("es-ES")} keywords. Importa hasta ${MAX_IMPORT_KEYWORDS.toLocaleString("es-ES")} de una vez.`
              : `${keywords.length.toLocaleString("es-ES")} keyword${keywords.length === 1 ? "" : "s"} por importar`}
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={tagId} className="text-sm font-medium">
            Etiqueta (opcional)
          </label>
          <input
            id={tagId}
            type="text"
            className="input input-bordered w-full"
            value={tag}
            maxLength={64}
            onChange={(event) => setTag(event.target.value)}
            placeholder="p. ej. Lista del cliente"
          />
        </div>

        <div className="flex items-start gap-2">
          <input
            id={statsId}
            type="checkbox"
            className="checkbox checkbox-sm mt-0.5"
            checked={fetchStats}
            onChange={(event) => setFetchStats(event.target.checked)}
          />
          <label htmlFor={statsId} className="text-sm leading-snug">
            Pedir ahora volumen, dificultad y CPC. Cada keyword consume
            créditos.
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onClose}
          disabled={isPending}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!canImport}
          onClick={() =>
            onImport({ keywords, tag: tag.trim() || null, fetchStats })
          }
        >
          {isPending ? "Importando..." : "Importar"}
        </button>
      </div>
    </Modal>
  );
}
