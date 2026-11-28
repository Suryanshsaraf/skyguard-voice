export default function Timeline({ items = [] }) {
  if (!items.length) return null;
  return (
    <ol className="relative space-y-3 border-l border-border pl-4">
      {items.map((item, index) => (
        <li key={index} className="relative">
          <span className="absolute -left-[21px] top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
          <p className="text-[11px] leading-relaxed text-muted-foreground">{item}</p>
        </li>
      ))}
    </ol>
  );
}