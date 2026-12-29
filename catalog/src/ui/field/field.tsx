import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

export interface FieldControl {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

export interface FieldProps {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  /** Says "optional" next to the label. Better than marking the many that are required. */
  optional?: boolean;
  /** At the end of the label line, such as a link to recover the password. */
  aside?: ReactNode;
  help?: string;
  error?: string;
  /** It was checked and it is right, such as a free user name. */
  success?: string;
  /** `side` puts the label at the start of the line, when there is room. */
  layout?: "above" | "side";
  className?: string;
  /** Receives the attributes that tie the control to its label, help and error. */
  children: (control: FieldControl) => ReactNode;
}

export function Field({ label, hideLabel, optional, aside, help, error, success, layout = "above", className, children }: FieldProps) {
  const { t } = useLocale();
  const id = useId();
  const note = error ?? success ?? help;
  const title = <label htmlFor={id} className={cn("text-xs font-medium text-foreground", hideLabel && "sr-only")}>{label}{optional && <span className="font-normal text-muted-foreground"> ({t("optional")})</span>}</label>;
  const body = (
    <>
      {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })}
      {note && <p id={`${id}-note`} className={cn("text-xs", error ? "text-danger" : success ? "text-success" : "text-muted-foreground")}>{note}</p>}
    </>
  );
  const head = aside ? <div className="flex items-baseline justify-between gap-2">{title}<span className="text-xs">{aside}</span></div> : title;
  if (layout === "side") return <div className={cn("@container", className)}><div className="grid gap-1.5 @md:grid-cols-[minmax(8rem,1fr)_2fr] @md:gap-x-6 @md:*:first:pt-3">{head}<div className="flex min-w-0 flex-col gap-1.5">{body}</div></div></div>;
  return <div className={cn("flex flex-col gap-1.5", className)}>{head}{body}</div>;
}
