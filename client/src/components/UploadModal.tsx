import { useEffect, useRef, useState, type DragEvent } from 'react';
import * as api from '../api';
import { computePeaks, decodeFile, encodeWav } from '../audio/wav';
import { engine } from '../audio/engine';
import { COLORS, MAX_CLIP_SECONDS, MAX_FILE_BYTES, formatClock, type SoundMeta } from '../types';
import { MetaFields } from './MetaFields';
import { Modal } from './Modal';
import { PlayIcon, StopIcon, UploadIcon } from './icons';

const MIN_CLIP = 0.05;
const EXT = /\.(mp3|wav|ogg)$/i;

export function UploadModal({ categories, onClose, onDone }: { categories: string[]; onClose: () => void; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [[start, end], setRange] = useState<[number, number]>([0, 0]);
  const [meta, setMeta] = useState<SoundMeta>({ title: '', category: categories.includes('SFX') ? 'SFX' : categories[0] ?? '', color: COLORS[0].value });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const stopPreview = useRef<(() => void) | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => stopPreview.current?.(), []);
  useEffect(() => {
    if (categories.length) setMeta((current) => current.category ? current : { ...current, category: categories[0] });
  }, [categories]);

  const duration = buffer?.duration ?? 0;

  async function pick(f: File | undefined) {
    if (!f) return;
    setError(null);
    if (!EXT.test(f.name)) return setError('Choose an .mp3, .wav or .ogg file.');
    if (f.size > MAX_FILE_BYTES) return setError('That file is larger than 5 MB.');
    try {
      const decoded = await decodeFile(f);
      stopPreview.current?.();
      setFile(f);
      setBuffer(decoded);
      setPeaks(computePeaks(decoded));
      setRange([0, Math.min(decoded.duration, MAX_CLIP_SECONDS)]);
      setMeta((m) => ({ ...m, title: m.title || f.name.replace(/\.[^.]+$/, '').slice(0, 28) }));
    } catch {
      setError('Could not read that audio file. Try another one.');
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void pick(e.dataTransfer.files[0]);
  };

  function setStart(v: number) {
    const s = Math.min(v, end - MIN_CLIP);
    setRange([s, Math.min(end, s + MAX_CLIP_SECONDS)]);
  }
  function setEnd(v: number) {
    const e = Math.max(v, start + MIN_CLIP);
    setRange([Math.max(start, e - MAX_CLIP_SECONDS), e]);
  }

  function togglePreview() {
    if (!buffer) return;
    if (previewing) {
      stopPreview.current?.();
      setPreviewing(false);
      return;
    }
    stopPreview.current = engine.preview(buffer, start, end, () => setPreviewing(false));
    setPreviewing(true);
  }

  async function submit() {
    if (!buffer) return;
    if (!meta.title.trim()) return setError('Give the sound a title.');
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', encodeWav(buffer, start, end), 'clip.wav');
      form.append('title', meta.title.trim());
      form.append('category', meta.category);
      form.append('color', meta.color);
      form.append('duration', String(end - start));
      await api.createSound(form);
      onDone();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
      setBusy(false);
    }
  }

  return (
    <Modal title="Add sound" onClose={onClose}>
      <div
        className={`drop${dragging ? ' over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <b>Drag an audio file here, or </b>
        <button type="button" className="link" onClick={() => input.current?.click()}>
          browse
        </button>
        <small>.mp3, .wav or .ogg · max 5 MB · 15 seconds recommended</small>
        <input ref={input} type="file" accept=".mp3,.wav,.ogg,audio/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      </div>

      {buffer && file && (
        <>
          <div className="file">
            <span>{file.name}</span>
            <span>
              {formatClock(duration)} · {(file.size / 1048576).toFixed(1)} MB
            </span>
          </div>

          <div>
            <div className="lbl">
              <span>Trim clip</span>
              <span className="mono">Clip length {formatClock(end - start)}</span>
            </div>
            <div className="wave" aria-hidden="true">
              {peaks.map((p, i) => {
                const t = ((i + 0.5) / peaks.length) * duration;
                return <i key={i} className={t >= start && t <= end ? '' : 'o'} style={{ height: `${Math.max(5, p * 100)}%` }} />;
              })}
              <span className="h" style={{ left: `${(start / duration) * 100}%` }} />
              <span className="h" style={{ left: `calc(${(end / duration) * 100}% - 4px)` }} />
            </div>
            <label className="rng">
              <span>Start</span>
              <input type="range" min={0} max={duration} step={0.05} value={start} onChange={(e) => setStart(Number(e.target.value))} />
              <span className="mono">{formatClock(start)}</span>
            </label>
            <label className="rng">
              <span>End</span>
              <input type="range" min={0} max={duration} step={0.05} value={end} onChange={(e) => setEnd(Number(e.target.value))} />
              <span className="mono">{formatClock(end)}</span>
            </label>
            <button type="button" className="pv" onClick={togglePreview}>
              {previewing ? <StopIcon /> : <PlayIcon />}
              {previewing ? 'Stop preview' : 'Preview Clip'}
            </button>
          </div>

          <MetaFields meta={meta} onChange={setMeta} categories={categories} />
          {!categories.includes(meta.category) && <p className="err" role="alert">Choose an available category.</p>}
        </>
      )}

      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}

      <div className="ft">
        <button className="cn" onClick={onClose}>
          Cancel
        </button>
        <button className="up" disabled={!buffer || busy || !categories.includes(meta.category)} onClick={() => void submit()}>
          <UploadIcon />
          {busy ? 'Uploading…' : 'Upload sound'}
        </button>
      </div>
    </Modal>
  );
}
