// A light that travels around the parent's border. The parent needs `position: relative`
// and a border radius (every `.panel` qualifies).
export default function BorderBeam({ color = "hsl(var(--primary))", duration = 5, width = 1.5 }) {
  return (
    <span
      aria-hidden="true"
      className="border-beam"
      style={{ "--beam-color": color, "--beam-duration": `${duration}s`, "--beam-width": `${width}px` }}
    />
  );
}
