import ConfidenceBar from "@/components/ConfidenceBar";
import StatusPill from "@/components/StatusPill";
import { LANGUAGES } from "@/lib/skyguard";

export default function TranscriptCard({ transcript }) {
  if (!transcript) {
    return (
      <div className="panel p-4">
        <p className="eyebrow">Caretaker evidence</p>
        <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
          No call transcript yet. Place a voice check to collect ground truth.
        </p>
      </div>
    );
  }

  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">Caretaker evidence</p>
        <StatusPill status={transcript.input_mode === "dtmf" ? "assigned" : "answered"} label={transcript.input_mode === "dtmf" ? "Menu key" : "Speech"} />
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-foreground">“{transcript.text}”</p>
      <p className="mt-1.5 text-[11px] text-muted-foreground">
        {LANGUAGES[transcript.language]?.label || transcript.language} · channel {transcript.channel || "voice-sim"}
      </p>
      <ConfidenceBar className="mt-3" value={transcript.confidence} label="ASR + classifier" />
      {transcript.keywords?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {transcript.keywords.map((keyword) => (
            <span key={keyword} className="rounded-full border border-border bg-background/60 px-2 py-0.5 text-[10px] text-muted-foreground">
              {keyword}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}