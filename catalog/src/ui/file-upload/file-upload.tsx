import { UploadSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Field } from "@/ui/field/field";

export interface FileUploadProps {
  label: string;
  /** Extensions, for example [".csv"]. */
  accept: string[];
  maxMegabytes: number;
  onFile: (file: File) => void;
  /** Why the last file did not work. */
  error?: string;
}

/** The file stays in the browser. `onFile` decides what to do with it. */
export function FileUpload({ label, accept, maxMegabytes, onFile, error }: FileUploadProps) {
  const { t } = useLocale();
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState<string>();

  function take(file: File | undefined) {
    if (!file) return;
    // A dropped file ignores `accept`.
    const problem = !accept.some((extension) => file.name.toLowerCase().endsWith(extension))
      ? t("fileType", { types: accept.join(", ") })
      : file.size > maxMegabytes * 1024 * 1024 ? t("fileSize", { n: maxMegabytes }) : undefined;
    setRefused(problem);
    if (!problem) onFile(file);
  }

  return (
    <div
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => { event.preventDefault(); setOver(false); take(event.dataTransfer.files[0]); }}
      className={cn("flex flex-col items-center gap-3 rounded-lg border border-dashed border-input p-8 text-center", over && "border-primary bg-subtle")}
    >
      <UploadSimple aria-hidden className="size-6 text-muted-foreground" />
      <Field label={label} help={t("fileHelp", { types: accept.join(", "), n: maxMegabytes })} error={refused ?? error} className="max-w-full items-center">
        {(control) => (
          <input
            {...control}
            type="file"
            accept={accept.join(",")}
            // Cleared, so the same file can be chosen again after a fix.
            onChange={(event) => { take(event.target.files?.[0]); event.target.value = ""; }}
            className="max-w-full text-sm text-foreground file:me-3 file:h-10 file:rounded-md file:border file:border-solid file:border-input file:bg-card file:px-4 file:text-sm file:font-medium file:text-foreground"
          />
        )}
      </Field>
    </div>
  );
}
