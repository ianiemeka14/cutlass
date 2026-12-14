import { useMemo } from "react";
import { clock, ShortSeg } from "./ClipFormat";

const BARS = 180;

/// The whole recording under the Create workspace: its real waveform, the
/// best moments lit where they happen in it, and where the picture is now.
/// A long recording's moments are hard to place from a list of timestamps;
/// here you can see that two came from the first ten minutes and none from
/// the last twenty. Clicking a moment loads it, like its card does.
export function RecordingMap(p: {
  duration: number;
  /// normalised peaks of the whole file (MediaInfo.waveform); empty = no audio
  waveform: number[];
  shorts: ShortSeg[];
  active: number | null;
  /// source time under the playhead, or null when the playhead is off the clip
  srcPlayhead: number | null;
  onPick: (i: number) => void;
}) {
  const bars = useMemo(() => {
    const w = p.waveform;
    if (!w.length) return Array.from({ length: BARS }, () => 0.12);
    return Array.from({ length: BARS }, (_, i) => {
      const a = Math.floor((i * w.length) / BARS);
      const b = Math.max(a + 1, Math.floor(((i + 1) * w.length) / BARS));
      let m = 0;
      for (let k = a; k < b && k < w.length; k++) m = Math.max(m, w[k]);
      return m;
    });
  }, [p.waveform]);

  if (!(p.duration > 0)) return null;
  const pct = (t: number) => `${Math.min(100, Math.max(0, (t / p.duration) * 100))}%`;
  const inMoment = (t: number) => p.shorts.some((s) => t >= s.start && t <= s.end);

  return (
    <section className="rec-map" aria-label="Your recording">
      <div className="rec-head">
        <span>
          <b>Your recording</b>
          {p.shorts.length ? " · where each moment comes from" : " · find the best moments to see where they are"}
        </span>
        <span className="rec-dur">{clock(p.duration)}</span>
      </div>
      <div className="rec-strip">
        {bars.map((v, i) => (
          <span
            key={i}
            className={`rec-bar${inMoment(((i + 0.5) / BARS) * p.duration) ? " hit" : ""}`}
            style={{ height: `${10 + Math.min(1, v) * 86}%` }}
          />
        ))}
        {p.shorts.map((s, i) => (
          <button
            key={i}
            className={`rec-mo${p.active === i ? " on" : ""}`}
            style={{ left: pct(s.start), width: `max(10px, ${((s.end - s.start) / p.duration) * 100}%)` }}
            onClick={() => p.onPick(i)}
            aria-label={`Moment ${i + 1}: ${s.label}`}
            title={`${i + 1}. ${s.label}`}
          >
            <span className="rec-flag">{i + 1}</span>
          </button>
        ))}
        {p.srcPlayhead !== null && <span className="rec-now" style={{ left: pct(p.srcPlayhead) }} />}
      </div>
    </section>
  );
}
