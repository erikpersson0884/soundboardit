import { useState, type FormEvent } from 'react';
import * as api from '../api';
import { Modal } from './Modal';

interface Props {
  categories: string[];
  onClose: () => void;
  onDone: () => Promise<void>;
}

function CategoryRow({ category, categories, busy, onRun }: {
  category: string;
  categories: string[];
  busy: boolean;
  onRun: (action: () => Promise<unknown>) => Promise<boolean>;
}) {
  const [name, setName] = useState(category);
  const [deleting, setDeleting] = useState(false);
  const alternatives = categories.filter((item) => item !== category);
  const [replacement, setReplacement] = useState('');
  const selected = alternatives.includes(replacement) ? replacement : alternatives[0] ?? '';

  return (
    <div className="category-row">
      <div className="category-edit">
        <input className="fld" aria-label={`Rename ${category}`} value={name} maxLength={32} onChange={(event) => setName(event.target.value)} />
        <button className="cn" disabled={busy || !name.trim() || name.trim() === category} onClick={() => void onRun(() => api.renameCategory(category, name.trim()))}>
          Rename
        </button>
        <button className="danger ghost" disabled={busy || alternatives.length === 0} onClick={() => setDeleting(!deleting)}>
          Delete
        </button>
      </div>
      {deleting && alternatives.length > 0 && (
        <div className="category-reassign">
          <label>
            Move sounds to
            <select className="fld" value={selected} onChange={(event) => setReplacement(event.target.value)}>
              {alternatives.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <button className="danger" disabled={busy} onClick={() => void onRun(() => api.deleteCategory(category, selected))}>
            Confirm delete
          </button>
          <button className="cn" disabled={busy} onClick={() => setDeleting(false)}>Cancel</button>
        </div>
      )}
    </div>
  );
}

export function CategoriesModal({ categories, onClose, onDone }: Props) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      await action();
      await onDone();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update categories.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    if (await run(() => api.createCategory(name.trim()))) setName('');
  }

  return (
    <Modal title="Manage categories" onClose={onClose}>
      <form className="category-create" onSubmit={(event) => void create(event)}>
        <label htmlFor="category-name">New category</label>
        <div className="category-edit">
          <input id="category-name" className="fld" value={name} maxLength={32} onChange={(event) => setName(event.target.value)} />
          <button className="up" type="submit" disabled={busy || !name.trim()}>Add</button>
        </div>
      </form>
      <div className="category-list">
        {categories.map((category) => <CategoryRow key={category} category={category} categories={categories} busy={busy} onRun={run} />)}
      </div>
      {categories.length === 1 && <p className="category-note">At least one category must remain.</p>}
      {error && <p className="err" role="alert">{error}</p>}
    </Modal>
  );
}
