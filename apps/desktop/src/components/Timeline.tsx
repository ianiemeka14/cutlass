import { RefObject, useMemo, useRef } from "react";
import { Clip, MediaItem, Presence, trackIndex, trackKind } from "../ipc";
import { formatTC, Switch } from "./ui";

export const TRACK_H = 64;
export const PPS_MIN = 12;
export const PPS_MAX = 160;

/// What a track is called on screen. The stored names (V1, A2) are the
/// file format and stay; people see "Video", "Video 2", "Audio".
export function trackLabel(t: string): string {
  const n = trackIndex(t);
  const kind = trackKind(t) === "audio" ? "Audio" : "Video";
  return n === 1 ? kind : `${kind} ${n}`;
}

const ICON = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const LockIcon = ({ open }: { open: boolean }) => (
  <svg {...ICON}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d={open ? "M8 11V7a4 4 0 0 1 7.5-2" : "M8 11V7a4 4 0 0 1 8 0v4"} />
  </svg>
);
const SpeakerIcon = ({ muted }: { muted: boolean }) => (
  <svg {...ICON}>
    <path d="M4 9v6h4l5 4V5L8 9z" />
    {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
  </svg>
);
const EyeIcon = ({ hidden }: { hidden: boolean }) => (
  <svg {...ICON}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {hidden && <path d="M3 3l18 18" />}
  </svg>
);
const CloseIcon = () => (
  <svg {...ICON} width={12} height={12}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export interface TrackCtl {
  lock: boolean;
  mute: boolean;
  hide: boolean;
}

export function Timeline(p: {
  tracks: string[];
  clips: Clip[];
  media: Record<string, MediaItem>;
  pps: number;
  onPps: (v: number) => void;
  playhead: number;
  peers: Presence[];
  selectedIds: string[];
  dragClipId: string | null;
  marquee: { x: number; y: number; w: number; h: number } | null;
  timelineEndS: number;
  snap: boolean;
  onSnap: (v: boolean) => void;
  markers: number[];
  trackCtl: Record<string, TrackCtl>;
  onTrackCtl: (track: string, patch: Partial<TrackCtl>) => void;
  height: number;
  lanesRef: RefObject<HTMLDivElement>;
  scrollRef: RefObject<HTMLDivElement>;
  onRulerPointerDown: (e: React.PointerEvent) => void;
  onRulerPointerMove: (e: React.PointerEvent) => void;
  onLanesPointerDown: (e: React.PointerEvent) => void;
  onClipPointerDown: (e: React.PointerEvent, clip: Clip) => void;
  onClipContextMenu: (e: React.MouseEvent, clip: Clip) => void;
  onClipPointerMove: (e: React.PointerEvent) => void;
  onClipPointerUp: () => void;
  onSeek: (t: number) => void;
  showTrackHeads: boolean;
  onAddVideoTrack: () => void;
  onAddAudioTrack: () => void;
  onRemoveTrack: (track: string) => void;
  canAddVideo: boolean;
  canAddAudio: boolean;
  dropActive: boolean; // a media item is being dragged toward the lanes
  /// Studio's tools; Create's one-clip timeline leaves them out
  onSplit?: () => void;
  onRippleDelete?: () => void;
  hasSelection?: boolean;
}) {
  const ticks = useMemo(
    () => Array.from({ length: Math.ceil(p.timelineEndS) + 1 }, (_, i) => i),
    [p.timelineEndS]
  );
  const labelEvery = p.pps < 24 ? 10 : p.pps < 60 ? 5 : 1;
  // the track-heads column mirrors the lanes' vertical scroll so headers
  // stay aligned with their lane when the stack is taller than the panel
  const headsRef = useRef<HTMLDivElement>(null);

  return (
    <section className="timeline" style={{ height: p.height }}>
      <div className="tl-toolbar">
        {p.onSplit && (
          <button className="tl-tool" onClick={p.onSplit} title="Split the clip under the playhead (S)">
            <svg {...ICON} width={15} height={15}>
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12" />
            </svg>
            Split
          </button>
        )}
        {p.onRippleDelete && (
          <button
            className="tl-tool"
            onClick={p.onRippleDelete}
            disabled={!p.hasSelection}
            title="Delete the selected clips and pull what follows in to close the gap (Shift+Delete)"
          >
            <svg {...ICON} width={15} height={15}>
              <path d="M4 7h16M4 17h16M9 12h6" />
            </svg>
            Delete and close gap
          </button>
        )}
        {p.onSplit && <span className="tl-sep" />}
        <Switch label="Snap to clips" checked={p.snap} onChange={p.onSnap} />
        <span className="tl-hint">
          Drag empty space to select · drag edges to trim · S splits · Shift+Delete closes the gap
        </span>
        <span className="spacer" />
        <span className="tl-zoom-label" title="Zoom (Ctrl+wheel)">
          <svg {...ICON}>
            <circle cx="11" cy="11" r="6.5" />
            <path d="M20 20l-4.4-4.4M8.5 11h5M11 8.5v5" />
          </svg>
        </span>
        <input
          className="zoom-slider"
          type="range"
          min={PPS_MIN}
          max={PPS_MAX}
          value={p.pps}
          onChange={(e) => p.onPps(Number(e.target.value))}
          title="Timeline zoom (Ctrl+wheel)"
        />
      </div>
      <div className="tl-body">
        {p.showTrackHeads && (
          <div className="track-heads" ref={headsRef}>
            <div className="track-head ruler-spacer">
              <button
                className="add-track-btn"
                title="Add a video track"
                disabled={!p.canAddVideo}
                onClick={p.onAddVideoTrack}
              >
                + Video
              </button>
              <button
                className="add-track-btn"
                title="Add an audio track"
                disabled={!p.canAddAudio}
                onClick={p.onAddAudioTrack}
              >
                + Audio
              </button>
            </div>
            {p.tracks.map((t) => {
              const ctl = p.trackCtl[t] ?? { lock: false, mute: false, hide: false };
              const isAudio = trackKind(t) === "audio";
              // V1/V2 are the protected defaults; everything else is removable
              const removable = isAudio || trackIndex(t) > 2;
              return (
                <div
                  className={`track-head${isAudio ? " audio" : ""}`}
                  key={t}
                  style={{ height: TRACK_H }}
                >
                  <span className="track-name" title={t}>
                    {trackLabel(t)}
                  </span>
                  <button
                    className={`track-btn${ctl.lock ? " on" : ""}`}
                    title={ctl.lock ? "Unlock track" : "Lock track"}
                    aria-label={ctl.lock ? "Unlock track" : "Lock track"}
                    aria-pressed={ctl.lock}
                    onClick={() => p.onTrackCtl(t, { lock: !ctl.lock })}
                  >
                    <LockIcon open={!ctl.lock} />
                  </button>
                  <button
                    className={`track-btn${ctl.mute ? " on" : ""}`}
                    title={ctl.mute ? "Unmute audio" : "Mute audio"}
                    aria-label={ctl.mute ? "Unmute audio" : "Mute audio"}
                    aria-pressed={ctl.mute}
                    onClick={() => p.onTrackCtl(t, { mute: !ctl.mute })}
                  >
                    <SpeakerIcon muted={ctl.mute} />
                  </button>
                  <button
                    className={`track-btn${ctl.hide ? " on" : ""}`}
                    title={ctl.hide ? "Show in program" : "Hide from program"}
                    aria-label={ctl.hide ? "Show in program" : "Hide from program"}
                    aria-pressed={ctl.hide}
                    onClick={() => p.onTrackCtl(t, { hide: !ctl.hide })}
                  >
                    <EyeIcon hidden={ctl.hide} />
                  </button>
                  {removable && (
                    <button
                      className="track-btn remove"
                      title="Remove this track (deletes its clips)"
                      aria-label="Remove this track (deletes its clips)"
                      onClick={() => p.onRemoveTrack(t)}
                    >
                      <CloseIcon />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div
          className="timeline-scroll"
          ref={p.scrollRef}
          onScroll={(e) => {
            const h = headsRef.current;
            if (h) h.scrollTop = e.currentTarget.scrollTop;
          }}
        >
          <div className="timeline-inner" style={{ width: p.timelineEndS * p.pps }}>
            <div
              className="ruler"
              onPointerDown={p.onRulerPointerDown}
              onPointerMove={p.onRulerPointerMove}
            >
              {ticks.map((s) => (
                <div className="tick" key={s} style={{ left: s * p.pps }}>
                  {s % labelEvery === 0 && <span>{formatTC(s)}</span>}
                </div>
              ))}
              {/* where the playhead is, on the ruler (the line is in the lanes) */}
              <div className="ruler-now" style={{ left: Math.max(32, p.playhead * p.pps) }}>
                {formatTC(p.playhead)}
              </div>
              {p.markers.map((m, i) => (
                <div
                  className="marker"
                  key={i}
                  style={{ left: m * p.pps }}
                  title={`Marker ${formatTC(m)} — click to jump`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    p.onSeek(m);
                  }}
                />
              ))}
            </div>
            <div
              className={`lanes${p.dropActive ? " drop-target" : ""}`}
              ref={p.lanesRef}
              onPointerDown={(e) => p.onLanesPointerDown(e)}
            >
              {p.tracks.map((track) => {
                const ctl = p.trackCtl[track] ?? { lock: false, mute: false, hide: false };
                const isAudio = trackKind(track) === "audio";
                return (
                  <div
                    className={`lane${ctl.hide ? " hidden-track" : ""}${ctl.lock ? " locked" : ""}${isAudio ? " lane-audio" : ""}`}
                    key={track}
                    style={{ height: TRACK_H }}
                  >
                    {p.clips
                      .filter((c) => c.track === track)
                      .map((clip) => (
                        <ClipView
                          key={clip.id}
                          clip={clip}
                          media={p.media[clip.media]}
                          pps={p.pps}
                          audio={isAudio}
                          dragging={p.dragClipId === clip.id}
                          selected={p.selectedIds.includes(clip.id)}
                          locked={ctl.lock}
                          onPointerDown={p.onClipPointerDown}
                          onContextMenu={p.onClipContextMenu}
                          onPointerMove={p.onClipPointerMove}
                          onPointerUp={p.onClipPointerUp}
                        />
                      ))}
                  </div>
                );
              })}
              {p.peers.map((peer) => (
                <div
                  className="peer-playhead"
                  key={peer.id}
                  style={{ left: peer.playhead * p.pps, background: peer.color }}
                >
                  <span style={{ background: peer.color }}>{peer.name}</span>
                </div>
              ))}
              <div className="playhead" style={{ left: p.playhead * p.pps }}>
                {/* grab the whole playhead line to scrub — dragging it never
                    draws a marquee (empty-lane drag does that instead) */}
                <div
                  className="playhead-grab"
                  title="Drag to move the playhead"
                  onPointerDown={p.onRulerPointerDown}
                  onPointerMove={p.onRulerPointerMove}
                />
                <div
                  className="playhead-head"
                  title="Drag to move the playhead"
                  onPointerDown={p.onRulerPointerDown}
                  onPointerMove={p.onRulerPointerMove}
                />
              </div>
              {p.marquee && (
                <div
                  className="tl-marquee"
                  style={{
                    left: p.marquee.x,
                    top: p.marquee.y,
                    width: p.marquee.w,
                    height: p.marquee.h,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClipView({
  clip,
  media,
  pps,
  audio,
  dragging,
  selected,
  locked,
  onPointerDown,
  onContextMenu,
  onPointerMove,
  onPointerUp,
}: {
  clip: Clip;
  media?: MediaItem;
  pps: number;
  audio: boolean;
  dragging: boolean;
  selected: boolean;
  locked: boolean;
  onPointerDown: (e: React.PointerEvent, clip: Clip) => void;
  onContextMenu: (e: React.MouseEvent, clip: Clip) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: () => void;
}) {
  const w = clip.len * pps;
  const isTitle = !!clip.text;

  const filmstrip = useMemo(() => {
    // audio bed → waveform only; a sound file has no frames to show anywhere
    if (!media || isTitle || audio || media.thumbs.length === 0) return [];
    // Cap the thumbnail count so a long clip doesn't spawn thousands of
    // <img> nodes and freeze the timeline; they flex-stretch to fill.
    const cellW = 56;
    const n = Math.max(1, Math.min(48, Math.floor(w / cellW)));
    const speed = clip.fx?.speed ?? 1;
    return Array.from({ length: n }, (_, i) => {
      const srcT = clip.src_in + (i / n) * clip.len * speed;
      const idx = Math.min(media.thumbs.length - 1, Math.floor(srcT * media.scrub_fps));
      return media.thumbs[idx];
    });
  }, [media, w, clip.src_in, clip.len, clip.fx?.speed, isTitle, audio]);

  const wave = useMemo(() => {
    const wf = media?.waveform;
    if (!media || !wf || wf.length < 2) return null;
    const dur = media.duration_s || 1;
    const i0 = Math.max(0, Math.floor((clip.src_in / dur) * wf.length));
    const i1 = Math.min(wf.length, Math.ceil(((clip.src_in + clip.len) / dur) * wf.length));
    const slice = wf.slice(i0, i1);
    const n = Math.min(220, slice.length);
    if (n < 2) return null;
    const pts: string[] = [];
    for (let i = 0; i < n; i++) {
      const v = slice[Math.floor((i / n) * slice.length)] ?? 0;
      pts.push(`${i},${30 - v * 28}`);
    }
    return { d: `M0,30 L${pts.join(" L")} L${n - 1},30 Z`, n };
  }, [media, clip.src_in, clip.len]);

  return (
    <div
      className={`clip${dragging ? " dragging" : ""}${selected ? " selected" : ""}${locked ? " locked" : ""}${isTitle ? " title-clip" : ""}${audio ? " audio-clip" : ""}`}
      style={{ left: clip.start * pps, width: w }}
      onPointerDown={(e) => onPointerDown(e, clip)}
      onContextMenu={(e) => onContextMenu(e, clip)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {isTitle ? (
        <span className="title-clip-label">{clip.text}</span>
      ) : (
        <div className="clip-strip">
          {filmstrip.map((src, i) => (
            <img key={i} src={src} alt="" draggable={false} />
          ))}
        </div>
      )}
      {wave && (
        <svg className="clip-wave" viewBox={`0 0 ${wave.n - 1} 30`} preserveAspectRatio="none">
          <path d={wave.d} />
        </svg>
      )}
      <span className="clip-name">{clip.name}</span>
      {(clip.fx?.trans_dur ?? 0) > 0.05 && (
        <div
          className="trans-badge"
          title={`${clip.fx?.trans_dip ? "Dip to black" : "Cross dissolve"} ${(clip.fx?.trans_dur ?? 0).toFixed(1)}s`}
        >
          ⧓
        </div>
      )}
      {Math.abs((clip.fx?.speed ?? 1) - 1) > 0.01 && (
        <div className="speed-badge">{(clip.fx?.speed ?? 1).toFixed(2).replace(/\.?0+$/, "")}×</div>
      )}
      <div className="trim-handle trim-l" />
      <div className="trim-handle trim-r" />
    </div>
  );
}
