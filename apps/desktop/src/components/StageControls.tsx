import { CLIP_FORMATS, ClipFormatDef } from "./ClipFormat";
import { Segmented } from "./ui";

/// Above the Create picture: the shape the clip is made for. Each option draws
/// its own shape, so Vertical, Square and Wide can be told apart at a glance.
export function ShapePicker(p: { format: ClipFormatDef; onFormat: (f: ClipFormatDef) => void }) {
  return (
    <div className="shape-pick" role="radiogroup" aria-label="Shape">
      {CLIP_FORMATS.map((f) => {
        const on = p.format.id === f.id;
        return (
          <button
            key={f.id}
            role="radio"
            aria-checked={on}
            className={`shape-opt${on ? " on" : ""}`}
            title={f.sub}
            onClick={() => p.onFormat(f)}
          >
            <span className="shape-ico" style={{ aspectRatio: `${f.w} / ${f.h}` }} aria-hidden="true" />
            {f.label}
          </button>
        );
      })}
    </div>
  );
}

/// Below the Create picture: how the footage fills the shape, captions, and
/// the export. Next to the picture, so each change is seen as it's made.
export function ClipDock(p: {
  formatLabel: string;
  reframe: "fill" | "blur";
  onReframe: (r: "fill" | "blur") => void;
  reframeX: number;
  onReframeX: (x: number) => void;
  // captions are opt-in: only burned onto a clip when this is on
  captionsOn: boolean;
  onToggleCaptions: (on: boolean) => void;
  hasClip: boolean;
  exporting: boolean;
  onExport: () => void;
}) {
  return (
    <div className="clip-dock">
      <span className="dock-lbl">Fit</span>
      <Segmented
        options={[
          { value: "fill", label: "Fill" },
          { value: "blur", label: "Blur behind" },
        ]}
        value={p.reframe}
        onChange={(v) => p.onReframe(v as "fill" | "blur")}
      />
      {p.reframe === "fill" && (
        <label className="dock-pan" title="Which part of the footage stays in frame">
          Keep in frame
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={p.reframeX}
            onChange={(e) => p.onReframeX(Number(e.target.value))}
          />
        </label>
      )}
      <button
        className={`dock-switch${p.captionsOn ? " on" : ""}`}
        role="switch"
        aria-checked={p.captionsOn}
        onClick={() => p.onToggleCaptions(!p.captionsOn)}
        title={
          p.captionsOn
            ? "On — the loaded clip gets captions from the transcript."
            : "Off — clips load without captions. Turn on any time to add them."
        }
      >
        Captions
        <span className="dock-track" aria-hidden="true">
          <span className="dock-thumb" />
        </span>
      </button>
      <button className="dock-export" disabled={!p.hasClip || p.exporting} onClick={p.onExport}>
        {p.exporting ? "Exporting…" : `Export ${p.formatLabel.toLowerCase()} clip`}
      </button>
    </div>
  );
}
