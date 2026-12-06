import { COLORS, MAX_TITLE, type SoundMeta } from '../types';

export function MetaFields({ meta, onChange, categories }: { meta: SoundMeta; onChange: (m: SoundMeta) => void; categories: string[] }) {
  return (
    <>
      <div>
        <div className="lbl">
          <label htmlFor="sound-title">Sound title</label>
          <span className="mono">
            {meta.title.length} / {MAX_TITLE}
          </span>
        </div>
        <input
          id="sound-title"
          className="fld"
          type="text"
          maxLength={MAX_TITLE}
          value={meta.title}
          onChange={(e) => onChange({ ...meta, title: e.target.value })}
        />
      </div>

      <div>
        <div className="lbl">
          <span>Category</span>
        </div>
        <div className="seg">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={c === meta.category ? 'on' : ''}
              aria-pressed={c === meta.category}
              onClick={() => onChange({ ...meta, category: c })}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="lbl">
          <span>Pad color</span>
        </div>
        <div className="sw">
          {COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              className={c.value === meta.color ? 'on' : ''}
              style={{ background: c.value }}
              aria-label={c.name}
              aria-pressed={c.value === meta.color}
              onClick={() => onChange({ ...meta, color: c.value })}
            />
          ))}
        </div>
      </div>
    </>
  );
}
