import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { engine } from './audio/engine';
import { CategoriesModal } from './components/CategoriesModal';
import { EditModal } from './components/EditModal';
import { FilterBar } from './components/FilterBar';
import { MobileDock } from './components/MobileDock';
import { Pad } from './components/Pad';
import { TopBar } from './components/TopBar';
import { UploadModal } from './components/UploadModal';
import { useAuth } from './hooks/useAuth';
import { useFavorites } from './hooks/useFavorites';
import { useSounds } from './hooks/useSounds';
import { HOTKEYS, type Sound } from './types';

export function App() {
  const { user, ready, isAdmin, authorityError, login, logout } = useAuth();
  const { sounds, categories, categoriesLoaded, loading, error, categoriesError, reload } = useSounds();
  const { favorites, toggle } = useFavorites();
  const playing = useSyncExternalStore(engine.subscribe, engine.getSnapshot);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [overlap, setOverlap] = useState(true);
  const [volume, setVolume] = useState(70);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<Sound | null>(null);
  const [managingCategories, setManagingCategories] = useState(false);

  const loginResult = useMemo(() => new URLSearchParams(window.location.search).get('login'), []);
  const modalOpen = uploading || editing !== null || managingCategories;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sounds.filter((s) => {
      if (q && !s.title.toLowerCase().includes(q)) return false;
      if (filter === 'Favorites') return favorites.has(s.id);
      return filter === 'All' || s.category === filter;
    });
  }, [sounds, query, filter, favorites]);

  useEffect(() => engine.setVolume(volume / 100), [volume]);
  useEffect(() => engine.preload(sounds), [sounds]);
  useEffect(() => {
    if (categoriesLoaded && filter !== 'All' && filter !== 'Favorites' && !categories.includes(filter)) setFilter('All');
  }, [categories, categoriesLoaded, filter]);

  const play = (s: Sound) => engine.play(s, overlap).catch((e) => console.error(e));

  // Keyboard triggers: 1-9, then Q-P, in the order pads are displayed.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select')) return;
      const sound = visible[HOTKEYS.indexOf(e.key.toUpperCase())];
      if (sound) void play(sound);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="app">
      <div className="wrap">
        <TopBar
          user={user}
          authReady={ready}
          isAdmin={isAdmin}
          isPlaying={playing.size > 0}
          volume={volume}
          onVolume={setVolume}
          onStopAll={() => engine.stopAll()}
          onSignIn={login}
          onSignOut={() => void logout()}
          onAdd={() => setUploading(true)}
          onManageCategories={() => setManagingCategories(true)}
        />
        <FilterBar query={query} onQuery={setQuery} filter={filter} onFilter={setFilter} categories={categories} overlap={overlap} onOverlap={setOverlap} />

        {loginResult && !user && ready && (
          <p className="notice" role="status">
            {loginResult === 'denied' ? 'Sign-in was cancelled.' : 'Sign-in did not complete. Try again.'}
          </p>
        )}
        {error && <p className="notice" role="alert">{error}</p>}
        {categoriesError && <p className="notice" role="alert">{categoriesError}</p>}
        {authorityError && <p className="notice" role="alert">{authorityError}</p>}

        {/* <div className="meta">
          {visible.length} {visible.length === 1 ? 'sound' : 'sounds'} · {overlap ? 'Polyphonic' : 'Monophonic'}
          <span className="hotkey-hint"> · press a pad’s key to trigger it</span>
        </div> */}

        {!loading && visible.length === 0 ? (
          <div className="empty">
            <h2>{sounds.length === 0 ? 'No sounds yet' : 'No sounds match'}</h2>
            <p>
              {sounds.length > 0
                ? 'Try a different search or filter.'
                : user
                  ? 'Add the first sound with the Add Sound button.'
                  : 'Sign in with Gamma to add the first sound.'}
            </p>
          </div>
        ) : (
          <main className="grid">
            {visible.map((s, i) => (
              <Pad
                key={s.id}
                sound={s}
                hotkey={HOTKEYS[i]}
                favorite={favorites.has(s.id)}
                token={playing.get(s.id)}
                canEdit={!!user && (user.id === s.ownerId || isAdmin)}
                onPlay={() => void play(s)}
                onFavorite={() => toggle(s.id)}
                onEdit={() => setEditing(s)}
              />
            ))}
          </main>
        )}
      </div>

      <MobileDock
        volume={volume}
        onVolume={setVolume}
        overlap={overlap}
        onOverlap={setOverlap}
        isPlaying={playing.size > 0}
        canAdd={!!user}
        onAdd={() => setUploading(true)}
        onStopAll={() => engine.stopAll()}
      />
      {uploading && <UploadModal categories={categories} onClose={() => setUploading(false)} onDone={() => void reload()} />}
      {editing && <EditModal sound={editing} categories={categories} onClose={() => setEditing(null)} onDone={() => void reload()} />}
      {managingCategories && isAdmin && <CategoriesModal categories={categories} onClose={() => setManagingCategories(false)} onDone={reload} />}
    </div>
  );
}
