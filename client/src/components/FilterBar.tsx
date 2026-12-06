import { SearchIcon, StarIcon } from './icons';

export const FILTERS = ['All', 'Memes', 'SFX', 'Music', 'Favorites'] as const;
export type Filter = (typeof FILTERS)[number];

interface Props {
  query: string;
  onQuery: (q: string) => void;
  filter: Filter;
  onFilter: (f: Filter) => void;
  overlap: boolean;
  onOverlap: (o: boolean) => void;
}

export function FilterBar({ query, onQuery, filter, onFilter, overlap, onOverlap }: Props) {
  return (
    <div className="bar">
      <div className="search">
        <SearchIcon />
        <input
          type="search"
          placeholder="Search sounds..."
          aria-label="Search sounds"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>
      <div className="pills">
        {FILTERS.map((f) => (
          <button key={f} className={`pill${f === filter ? ' on' : ''}`} aria-pressed={f === filter} onClick={() => onFilter(f)}>
            {f === 'Favorites' && <StarIcon />}
            {f}
          </button>
        ))}
      </div>
      <label className="ov">
        <input type="checkbox" checked={overlap} onChange={(e) => onOverlap(e.target.checked)} />
        Overlap sounds
      </label>
    </div>
  );
}
