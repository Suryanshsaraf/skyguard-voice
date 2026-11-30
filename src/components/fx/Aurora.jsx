// Fixed, slow-moving aurora behind the whole console (Aceternity "Aurora Background" /
// ReactBits "Aurora"), plus a chart-paper dot grid and a whisper of film grain.
export default function Aurora() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="aurora-blob"
        style={{
          width: "46vw",
          height: "46vw",
          left: "-8vw",
          top: "-18vw",
          background: "hsl(var(--primary))",
          animation: "aurora-a 26s ease-in-out infinite",
        }}
      />
      <div
        className="aurora-blob"
        style={{
          width: "38vw",
          height: "38vw",
          right: "-10vw",
          top: "-12vw",
          background: "hsl(var(--info))",
          animation: "aurora-b 32s ease-in-out infinite",
        }}
      />
      <div
        className="aurora-blob"
        style={{
          width: "30vw",
          height: "30vw",
          left: "34vw",
          top: "38vh",
          background: "hsl(168 70% 45%)",
          animation: "aurora-c 38s ease-in-out infinite",
          opacity: "calc(var(--aurora-opacity) * 0.55)",
        }}
      />
      <div className="dot-grid absolute inset-0" />
      <div className="noise absolute inset-0" />
    </div>
  );
}
