import { Segmented } from "./ui";

/// Monthly AI allowance (mirrors ipc.AiUsage). remaining_minutes = -1 ⇒ unlimited.
export type AiUsageInfo = {
  used_minutes: number;
  remaining_minutes: number;
  unlimited: boolean;
};

/// The output shape a Create clip is made for.
export type ClipFormatDef = { id: string; label: string; sub: string; w: number; h: number };
export const CLIP_FORMATS: ClipFormatDef[] = [
  { id: "vertical", label: "Vertical", sub: "Shorts · TikTok · Reels", w: 1080, h: 1920 },
  { id: "square", label: "Square", sub: "Feed posts", w: 1080, h: 1080 },
  { id: "wide", label: "Wide", sub: "YouTube · landscape", w: 1920, h: 1080 },
];

/// A candidate short: a source-time range with a preview label, and (for
/// AI-free highlight picks) the signals that made it stand out.
export type ShortSeg = { start: number; end: number; label: string; reasons?: string[] };

/// 0:42, 47:12, 1:02:05
export const clock = (secs: number) => {
  const t = Math.max(0, Math.round(secs));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

/// The Create tab's left column: the best moments in the video. One button
/// finds them (transcribe, then the AI reads the transcript), and each comes
/// back as a card; picking one loads it as the clip. The clip's shape, fit,
/// captions and export sit with the picture instead (StageControls), where
/// you can see what they change.
export function ClipFormat(p: {
  hasClip: boolean;
  /// the source's length, for "5 in 47:12" (0 = unknown)
  sourceDur: number;
  // "Find best moments" transcribes (progress %) then hands the transcript to
  // the AI (aiFinding) — one button, two phases.
  transcribing: boolean;
  transcribePct: number;
  /// "about 4 min left" once there's enough progress to project from
  transcribeEta: string | null;
  aiFinding: boolean;
  // how the transcription runs: "fast" = cloud GPU, "private" = on-device
  transcribeMode: "fast" | "private";
  onTranscribeMode: (m: "fast" | "private") => void;
  // monthly AI allowance readout (null = unknown/hidden)
  usage: AiUsageInfo | null;
  onBuyCredits: () => void;
  onFindHighlights: () => void;
  // manual fallback: chop one long clip into even short-ready segments
  canSplit: boolean;
  shorts: ShortSeg[];
  /// These moments came from the on-device finder because the server couldn't
  /// be reached. Say so — results found by scoring audio and wording are
  /// rougher than results found by reading the transcript, and an unexplained
  /// drop in quality reads as the AI getting worse.
  shortsOffline: boolean;
  activeShort: number | null;
  onSplit: () => void;
  onPickShort: (i: number) => void;
}) {
  const finding = p.transcribing || p.aiFinding;
  const pct = Math.round(p.transcribePct);
  const found = p.shorts.length > 0;
  // THE headline action: AI reads the whole clip and pulls the best moments,
  // each loads as a short ready to export. Above the list until there is one,
  // then under it, so the moments come first.
  const findButton = (
    <button
      className={`mo-find${finding ? " loading" : ""}${found ? " again" : ""}`}
      disabled={finding || !p.hasClip}
      onClick={p.onFindHighlights}
      title="Transcribes the clip, then the AI finds the funniest, most exciting and pivotal standout moments"
    >
      {p.transcribing && <span className="mo-find-fill" style={{ width: `${Math.max(3, p.transcribePct)}%` }} />}
      {p.aiFinding && <span className="mo-find-scan" />}
      <span className="mo-find-label">
        {p.transcribing
          ? `Reading the video… ${pct}%${p.transcribeEta ? ` · ${p.transcribeEta}` : ""}`
          : p.aiFinding
          ? "Finding the best moments…"
          : found
          ? "Find them again"
          : "Find the best moments"}
      </span>
    </button>
  );
  // No percentage exists for this step, so say up front that a long video
  // takes a while — otherwise a two-minute wait looks like a hang.
  const aiHint = p.aiFinding ? (
    <div className="mo-hint">The AI is reading the whole video — a long one can take a couple of minutes.</div>
  ) : null;
  return (
    <section className="moments" aria-label="Best moments">
      <div className="mo-head">
        <h2 className="mo-title">Best moments</h2>
        {found && (
          <span className="mo-count">
            {p.shorts.length}
            {p.sourceDur > 0 ? ` in ${clock(p.sourceDur)}` : ""}
          </span>
        )}
      </div>
      {!found && !finding && (
        <p className="mo-intro">
          {p.hasClip
            ? "Cutlass reads the whole video and pulls out the moments worth posting. Each one becomes a clip in the shape you pick."
            : "Add a video, and Cutlass will read the whole thing and pull out the moments worth posting."}
        </p>
      )}

      {!found && findButton}
      {!found && aiHint}

      {found && (
        <>
          {p.shortsOffline && (
            <div className="mo-offline">
              Found on your machine — no connection. These come from audio and wording rather than the AI
              reading the clip, so they're rougher. Run it again once you're online.
            </div>
          )}
          <div className="mo-hint">Pick one to load it as your clip.</div>
          <div className="mo-list">
            {p.shorts.map((s, i) => (
              <button
                key={i}
                className={`mo-card${p.activeShort === i ? " on" : ""}`}
                aria-pressed={p.activeShort === i}
                onClick={() => p.onPickShort(i)}
                title={s.label}
              >
                <span className="mo-n">{i + 1}</span>
                <span className="mo-body">
                  <span className="mo-label">{s.label}</span>
                  <span className="mo-meta">
                    {clock(s.start)}–{clock(s.end)} · {Math.round(s.end - s.start)}s
                  </span>
                  {/* the AI's reasons are sentences, not tags */}
                  {s.reasons && s.reasons.length > 0 && <span className="mo-why">{s.reasons.join(" · ")}</span>}
                </span>
              </button>
            ))}
          </div>
          {findButton}
          {aiHint}
        </>
      )}

      {/* Speed vs privacy: cloud GPU (fast) or on-device (private). Neither
          ever sends video. Note the hint below does NOT promise that nothing
          leaves in Private — Find the best moments sends the transcript in
          both modes, and the mode picker is exactly where someone decides
          they are safe offline. */}
      <div className="mo-row">
        <span className="mo-lbl">Transcribe</span>
        <Segmented
          options={[
            { value: "fast", label: "Fast" },
            { value: "private", label: "Private" },
          ]}
          value={p.transcribeMode}
          onChange={(v) => p.onTranscribeMode(v as "fast" | "private")}
        />
      </div>
      <div className="mo-hint">
        {p.transcribeMode === "fast"
          ? "Cloud GPU — seconds, even for long videos. Audio (not your video) is sent to transcribe, then discarded."
          : "On-device — your audio never leaves. Slower on long videos. Finding the best moments still sends the transcript."}
      </div>

      {/* Only a real limit is worth a line. Unlimited means an owner machine
          (or a server with no cap set), and it used to say "unlimited during
          beta" — out of date once Cutlass went on sale, and right under the
          button every demo and ad is filmed on. */}
      {p.usage && !p.usage.unlimited && (
        <div className={`mo-usage${p.usage.remaining_minutes <= 15 ? " low" : ""}`}>
          {Math.max(0, Math.round(p.usage.remaining_minutes))} min of AI left this month ·{" "}
          <button className="mo-usage-buy" onClick={p.onBuyCredits}>
            Buy more
          </button>
        </div>
      )}

      {p.canSplit && (
        <button className="mo-split" disabled={finding} onClick={p.onSplit}>
          Or split into even shorts
        </button>
      )}
    </section>
  );
}
