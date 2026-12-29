import { CaretDownIcon } from "@phosphor-icons/react";
import { NavigationMenu } from "radix-ui";
import type { ReactNode } from "react";

export interface NavMenuProps {
  /** Names it for screen readers. */
  label: string;
  items: { title: string; href?: string; items?: { title: string; href: string; description?: string; icon?: ReactNode }[] }[];
  /** Address of the open page. */
  current?: string;
}

const top = "inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium hover:bg-subtle data-[state=open]:bg-subtle aria-[current=page]:text-primary";

/** The main links of a site, where some open a panel with more. The panels work with a tap and with the keyboard too. */
export function NavMenu({ label, items, current }: NavMenuProps) {
  return (
    <NavigationMenu.Root aria-label={label} className="relative z-30">
      <NavigationMenu.List className="flex flex-wrap items-center gap-1 text-foreground">
        {items.map(({ title, href, items: more }) => (
          <NavigationMenu.Item key={title}>
            {more?.length ? (
              <>
                <NavigationMenu.Trigger className={`group ${top}`}>{title}<CaretDownIcon aria-hidden weight="bold" className="size-3 transition-transform group-data-[state=open]:rotate-180" /></NavigationMenu.Trigger>
                <NavigationMenu.Content>
                  <ul className={`grid gap-1 p-2 ${more.length > 3 ? "w-[min(38rem,calc(100vw-2rem))] sm:grid-cols-2" : "w-[min(20rem,calc(100vw-2rem))]"}`}>
                    {more.map((link) => (
                      <li key={link.title}>
                        <NavigationMenu.Link href={link.href} active={link.href === current} className="flex h-full gap-3 rounded-md p-3 hover:bg-subtle [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-primary">
                          {link.icon}<span className="text-sm"><span className="font-medium">{link.title}</span>{link.description && <span className="mt-0.5 block text-pretty text-muted-foreground">{link.description}</span>}</span>
                        </NavigationMenu.Link>
                      </li>
                    ))}
                  </ul>
                </NavigationMenu.Content>
              </>
            ) : <NavigationMenu.Link href={href} active={href === current} className={top}>{title}</NavigationMenu.Link>}
          </NavigationMenu.Item>
        ))}
      </NavigationMenu.List>
      <div className="absolute start-0 top-full pt-2"><NavigationMenu.Viewport className="h-(--radix-navigation-menu-viewport-height) w-(--radix-navigation-menu-viewport-width) overflow-hidden rounded-lg panel-high text-foreground transition-[width,height] duration-200" /></div>
    </NavigationMenu.Root>
  );
}
