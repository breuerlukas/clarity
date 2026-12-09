import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Copy } from "lucide-react";

/** A shell command to run on the server, copied with one click. */
export function CommandLine({ command }: { command: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-raised py-1.5 pr-1.5 pl-4">
      <code className="flex-1 truncate text-sm">{command}</code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? t("common.copied") : t("common.copy")}
        className="grid size-8 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-raised-strong hover:text-foreground"
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      </button>
    </div>
  );
}