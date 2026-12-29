import type { ReactNode } from "react";

/** For options that are changed now and then, in groups that save on their own. */
export function Settings({ header, groups }: { header?: ReactNode; groups?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {header}
      {groups}
    </div>
  );
}
