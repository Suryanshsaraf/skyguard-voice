// A compact audit rail. Items are human-readable event strings recorded by the services layer.
export default function Timeline({ items = [] }) {
  if (!items.length) return null;
  return (
    <ol className="relative space-y-3.5 border-l border-border pl-4">
      {items.map((item, index) => {
        const latest = index === items.length - 1;
        return (
          <li key={index} className="relative">
            <span
              className={
                latest
                  ? "absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-primary ring-4 ring-primary/15"
                  : "absolute -left-[19px] top-1.5 h-1.5 w-1.5 rounded-full bg-border-strong"
              }
            />
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">{item}</p>
          </li>
        );
      })}
    </ol>
  );
}
