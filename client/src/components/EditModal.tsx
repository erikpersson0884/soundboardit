import { useState } from 'react';
import * as api from '../api';
import type { Sound, SoundMeta } from '../types';
import { MetaFields } from './MetaFields';
import { Modal } from './Modal';

export function EditModal({ sound, categories, onClose, onDone }: { sound: Sound; categories: string[]; onClose: () => void; onDone: () => void }) {
  const [meta, setMeta] = useState<SoundMeta>({ title: sound.title, category: sound.category, color: sound.color });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onDone();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <Modal title="Edit sound" onClose={onClose}>
      <MetaFields meta={meta} onChange={setMeta} categories={categories} />
      {!categories.includes(meta.category) && <p className="err" role="alert">Choose an available category.</p>}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <div className="ft split">
        {confirming ? (
          <button className="danger" disabled={busy} onClick={() => void run(() => api.deleteSound(sound.id))}>
            Confirm delete
          </button>
        ) : (
          <button className="danger ghost" onClick={() => setConfirming(true)}>
            Delete sound
          </button>
        )}
        <span className="grow" />
        <button className="cn" onClick={onClose}>
          Cancel
        </button>
        <button className="up" disabled={busy || !meta.title.trim() || !categories.includes(meta.category)} onClick={() => void run(() => api.updateSound(sound.id, { ...meta, title: meta.title.trim() }))}>
          Save changes
        </button>
      </div>
    </Modal>
  );
}
