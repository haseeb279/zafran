import Image from "next/image";

/** Real photo when uploaded; otherwise an ornamental monogram plate so the menu never looks unfinished. */
export function DishImage({ src, alt, sizes, priority, className = "" }: { src?: string | null; alt: string; sizes?: string; priority?: boolean; className?: string }) {
  if (src) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <Image src={src} alt={alt} fill sizes={sizes ?? "(max-width:768px) 100vw, 33vw"} priority={priority} className="object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.06]" />
      </div>
    );
  }
  return (
    <div className={`@container relative overflow-hidden bg-surface ${className}`} aria-hidden>
      <div className="pattern absolute inset-0 opacity-[0.12]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,color-mix(in_oklab,var(--c-primary)_25%,transparent),transparent_60%)]" />
      <div className="absolute inset-0 grid place-items-center">
        <div className="grid aspect-square w-[56%] max-w-40 place-items-center rounded-full border border-primary/40 font-display text-[clamp(1.25rem,26cqw,4rem)] leading-none text-primary">
          {alt.trim().charAt(0)}
        </div>
      </div>
    </div>
  );
}
