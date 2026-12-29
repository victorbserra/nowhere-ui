import { Avatar } from "@/ui/avatar/avatar";

/** What someone said, with who said it. */
export function Quote({ text, name, role, image }: { text: string; name: string; role?: string; image?: string }) {
  return (
    <figure className="flex h-full flex-col gap-5">
      <blockquote className="flex-1 leading-relaxed text-pretty text-foreground"><p>“{text}”</p></blockquote>
      <figcaption className="flex items-center gap-3 text-sm"><Avatar name={name} src={image} /><span><span className="block font-medium text-foreground">{name}</span>{role && <span className="block text-muted-foreground">{role}</span>}</span></figcaption>
    </figure>
  );
}
