import { cn } from "@/lib/utils";

// Standard panel header: a quiet label, a clear title, and optional trailing controls.
// Used across panels so every section is introduced the same way.
export default function SectionHeader({ label, title, icon: Icon, children, className, bordered = true }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3",
        bordered && "border-b border-border px-5 py-4",
        className,
      )}
    >
      <div className="min-w-0 space-y-0.5">
        {label && <p className="eyebrow">{label}</p>}
        <h2 className="flex items-center gap-2 font-heading text-[15px] font-semibold leading-tight text-foreground">
          {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
          {title}
        </h2>
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
