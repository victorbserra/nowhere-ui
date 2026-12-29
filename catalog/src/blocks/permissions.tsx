import { CheckIcon, MinusIcon } from "@phosphor-icons/react";
import { useLocale } from "@/lib/locale";

export interface PermissionsProps {
  label: string;
  roles: string[];
  /** Each action, and the roles that can do it. */
  items: { action: string; roles: string[] }[];
}

/** Who can do what. It only informs: the server is what allows or refuses. */
export function Permissions({ label, roles, items }: PermissionsProps) {
  const { t } = useLocale();
  return (
    <div role="region" aria-label={label} tabIndex={0} className="panel overflow-x-auto rounded-lg">
      <table className="w-full text-sm text-foreground">
        <caption className="px-5 pt-5 pb-2 text-start font-semibold">{label}</caption>
        <thead><tr className="border-b border-border"><td />{roles.map((role) => <th key={role} scope="col" className="px-4 py-row text-center font-medium whitespace-nowrap">{role}</th>)}</tr></thead>
        <tbody>{items.map(({ action, roles: allowed }) => <tr key={action} className="border-b border-border last:border-0"><th scope="row" className="px-5 py-row text-start font-normal">{action}</th>{roles.map((role) => { const can = allowed.includes(role); const Icon = can ? CheckIcon : MinusIcon; return <td key={role} className="px-4 py-row"><Icon aria-hidden weight="bold" className={can ? "mx-auto size-4 text-success" : "mx-auto size-4 text-input"} /><span className="sr-only">{t(can ? "yes" : "no")}</span></td>; })}</tr>)}</tbody>
      </table>
    </div>
  );
}
