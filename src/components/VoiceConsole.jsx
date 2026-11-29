import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mic, PhoneCall, PhoneOff, Send, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CallResultCard from "@/components/CallResultCard";
import StatusPill from "@/components/StatusPill";
import { escalateCall, startVoiceCheck, submitVoiceReply } from "@/lib/server-fns";
import { LANGUAGES, PARAMS, SCENARIOS } from "@/lib/skyguard";

const PARAM_OPTIONS = ["pressure", "temperature", "humidity"];

export default function VoiceConsole({ stations = [], anomalies = [], initialStationId, incidentId }) {
  const queryClient = useQueryClient();
  const startCall = useServerFn(startVoiceCheck);
  const sendReply = useServerFn(submitVoiceReply);
  const escalate = useServerFn(escalateCall);

  const [stationId, setStationId] = useState(initialStationId || stations[0]?.id || "");
  const [anomalyId, setAnomalyId] = useState("");
  const [language, setLanguage] = useState("hindi");
  const [call, setCall] = useState(null);
  const [reply, setReply] = useState("");
  const [result, setResult] = useState(null);
  const [repeatNotice, setRepeatNotice] = useState("");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const station = stations.find((item) => item.id === stationId) || null;
  const openAnomalies = anomalies.filter((item) => item.station_id === stationId && item.status === "open");

  useEffect(() => {
    if (stationId || stations.length === 0) return;
    const preferred = stations.some((item) => item.id === initialStationId) ? initialStationId : stations[0].id;
    setStationId(preferred);
  }, [stations, stationId, initialStationId]);

  useEffect(() => {
    if (!station) return;
    setLanguage(LANGUAGES[station.language] ? station.language : "hindi");
    setAnomalyId(openAnomalies[0]?.id || "");
  }, [stationId]);

  const selectedAnomaly = anomalies.find((item) => item.id === anomalyId) || null;
  const scenarios = SCENARIOS[call?.script?.language || language] || SCENARIOS.hindi;

  const reset = () => {
    recognitionRef.current?.stop?.();
    recognitionRef.current = null;
    setListening(false);
    setCall(null);
    setResult(null);
    setRepeatNotice("");
    setReply("");
    setError("");
  };

  const placeCall = async () => {
    if (!stationId) return;
    setBusy("start");
    setError("");
    setRepeatNotice("");
    try {
      const response = await startCall({
        data: { stationId, anomalyId: anomalyId || undefined, incidentId: incidentId || undefined, language },
      });
      setCall(response);
      setResult(null);
    } catch (err) {
      setError(err?.message || "The call could not be placed.");
    } finally {
      setBusy(null);
    }
  };

  const speakText = (text, speechLang) => {
    if (typeof window === "undefined" || !window.speechSynthesis || !text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang || "hi-IN";
    utterance.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const send = async (text, mode = "voice") => {
    if (!call || !String(text).trim()) return;
    setBusy("reply");
    setError("");
    setRepeatNotice("");
    try {
      const response = await sendReply({
        data: { callId: call.callId, replyText: String(text).trim(), inputMode: mode },
      });
      if (response.repeated) {
        setRepeatNotice("Question repeated aloud. Waiting for caretaker response (1, 2, 3 or spoken observation).");
        speakText(response.script?.text || call.script.text, call.script.speech);
        setReply("");
        queryClient.invalidateQueries();
        return;
      }
      setResult(response);
      setReply("");
      queryClient.invalidateQueries();
    } catch (err) {
      setError(err?.message || "The reply could not be processed.");
    } finally {
      setBusy(null);
    }
  };

  const noAnswer = async () => {
    if (!call) return;
    setBusy("escalate");
    setError("");
    try {
      const response = await escalate({ data: { callId: call.callId, reason: "No answer on two attempts" } });
      setResult({
        outcome: "review",
        title: "Escalated to supervisor",
        body: "Two attempts went unanswered. An SMS and a supervisor callback are queued, and the anomaly stays unresolved — silence never dismisses a reading.",
        confidence: 0,
        asrConfidence: 0,
        keywords: ["no answer", "escalated"],
        incidentId: response.incidentId,
        reference: response.reference || "review queue",
      });
      queryClient.invalidateQueries();
    } catch (err) {
      setError(err?.message || "Escalation failed.");
    } finally {
      setBusy(null);
    }
  };

  const speak = () => {
    if (!call || typeof window === "undefined" || !window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(call.script.text);
    utterance.lang = call.script.speech;
    utterance.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    if (!call) return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setError("This browser cannot capture the microphone — type the reply instead.");
      return;
    }
    setError("");
    const recognition = new Recognition();
    recognition.lang = call.script.speech || "hi-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript.trim()) setReply(transcript.trim());
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error !== "aborted") setError("Microphone unavailable — allow access or type the reply.");
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <p className="eyebrow">Human in the loop</p>
          <h2 className="mt-1 font-heading text-base font-medium text-foreground">Voice check console</h2>
        </div>
        <StatusPill status="pending" label="Simulation mode" />
      </div>

      <div className="space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <p className="eyebrow">Station</p>
            <Select value={stationId} onValueChange={(value) => { setStationId(value); reset(); }}>
              <SelectTrigger className="h-9 border-border bg-background/60 text-xs">
                <SelectValue placeholder="Select station" />
              </SelectTrigger>
              <SelectContent>
                {stations.map((item) => (
                  <SelectItem key={item.id} value={item.id} className="text-xs">
                    {item.code} · {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <p className="eyebrow">Flagged reading</p>
            <Select
              value={anomalyId || "none"}
              onValueChange={(value) => setAnomalyId(value === "none" ? "" : value)}
              disabled={Boolean(call)}
            >
              <SelectTrigger className="h-9 border-border bg-background/60 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none" className="text-xs">
                  Manual check · no open anomaly
                </SelectItem>
                {openAnomalies.map((item) => (
                  <SelectItem key={item.id} value={item.id} className="text-xs">
                    {PARAMS[item.parameter]?.label} {Number(item.value).toFixed(1)} {PARAMS[item.parameter]?.unit}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <p className="eyebrow">Language</p>
            <Select value={language} onValueChange={setLanguage} disabled={Boolean(call)}>
              <SelectTrigger className="h-9 border-border bg-background/60 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LANGUAGES).map(([key, meta]) => (
                  <SelectItem key={key} value={key} className="text-xs">
                    {meta.label} · {meta.native}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {!call && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" className="rounded-full" onClick={placeCall} disabled={!stationId || busy === "start"}>
              {busy === "start" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <PhoneCall className="mr-1.5 h-3.5 w-3.5" />}
              Place call
            </Button>
            {station && (
              <p className="text-[11px] text-muted-foreground">
                Dialling {station.caretaker_name || "caretaker"} · {station.caretaker_contact || "no number on file"}
              </p>
            )}
          </div>
        )}

        {call && (
          <div className="animate-soft-in space-y-4 rounded-xl border border-border bg-background/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10">
                  <PhoneCall className="h-4 w-4 text-emerald-300" />
                  <span className="absolute inset-0 animate-ping rounded-full border border-emerald-500/25" />
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">{call.station.caretaker_name || "Caretaker"}</p>
                  <p className="num text-[11px] text-muted-foreground">
                    {call.station.caretaker_contact || "—"} · {LANGUAGES[call.script.language].label} · connected
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" className="rounded-full border-border" onClick={speak}>
                  <Volume2 className="mr-1.5 h-3.5 w-3.5" />
                  Play prompt
                </Button>
                <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={reset}>
                  <PhoneOff className="mr-1.5 h-3.5 w-3.5" />
                  End
                </Button>
              </div>
            </div>

            <p className="rounded-lg border border-border bg-card/60 p-3 text-[12px] leading-relaxed text-foreground">
              {call.script.text}
            </p>
            {repeatNotice && (
              <p className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11px] text-primary">
                {repeatNotice}
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              {call.script.menu.map((option) => (
                <button
                  key={option.digit}
                  type="button"
                  disabled={Boolean(result) || busy === "reply"}
                  onClick={() => send(option.digit, "dtmf")}
                  className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:opacity-50"
                >
                  <span className="num text-foreground">{option.digit}</span> · {option.label}
                </button>
              ))}
            </div>

            {selectedAnomaly && (
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Neighbour check · {selectedAnomaly.neighbor_note}
              </p>
            )}

            {!result && (
              <div className="space-y-2">
                <p className="eyebrow">Caretaker reply</p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {scenarios.map((scenario) => (
                    <button
                      key={scenario.key}
                      type="button"
                      disabled={busy === "reply"}
                      onClick={() => send(scenario.text)}
                      className="rounded-lg border border-border bg-background/60 p-2.5 text-left transition-colors hover:border-primary/40 disabled:opacity-50"
                    >
                      <span className="block text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        {scenario.label}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-foreground">{scenario.text}</span>
                    </button>
                  ))}
                </div>
                <Textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Speak or type what the caretaker says, in any of the four languages…"
                  className="min-h-[64px] border-border bg-background/60 text-xs"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full border-border"
                    onClick={startListening}
                    disabled={listening || busy === "reply"}
                  >
                    {listening ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Mic className="mr-1.5 h-3.5 w-3.5" />}
                    {listening ? "Listening…" : "Speak reply"}
                  </Button>
                  <Button size="sm" className="rounded-full" onClick={() => send(reply)} disabled={!reply.trim() || busy === "reply"}>
                    {busy === "reply" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Send className="mr-1.5 h-3.5 w-3.5" />}
                    Send reply
                  </Button>
                  <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={noAnswer} disabled={busy === "escalate"}>
                    No answer · escalate
                  </Button>
                  {busy === "reply" && <span className="text-[11px] text-muted-foreground">Transcribing…</span>}
                </div>
              </div>
            )}

            {result && <CallResultCard result={result} onReset={reset} />}
          </div>
        )}

        {error && <p className="text-[11px] text-rose-300">{error}</p>}
      </div>
    </section>
  );
}