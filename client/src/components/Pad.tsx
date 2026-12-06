import type { CSSProperties } from 'react';
import { formatDuration, type Sound } from '../types';
import { PencilIcon, StarIcon } from './icons';

interface Props {
  sound: Sound;
  hotkey?: string;
  favorite: boolean;
  /** Token of the newest playback of this sound; undefined when idle. */
  token?: number;
  canEdit: boolean;
  onPlay: () => void;
  onFavorite: () => void;
  onEdit: () => void;
}

export function Pad({ sound, hotkey, favorite, token, canEdit, onPlay, onFavorite, onEdit }: Props) {
  const playing = token !== undefined;
  return (
    <div className={`pad${playing ? ' play' : ''}`} style={{ '--c': sound.color } as CSSProperties}>
      <button className="face" onClick={onPlay} aria-label={`Play ${sound.title}`}>
        {hotkey ? <span className="key">{hotkey}</span> : <span />}
        <span className="name">{sound.title}</span>
        <span className="foot">
          <span className="dur">{formatDuration(sound.duration)}</span>
          {playing && (
            <span className="eq" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
      </button>
      {/* key={token} restarts the sweep whenever the pad is retriggered */}
      {playing && <div key={token} className="prog" style={{ animationDuration: `${sound.duration}s` }} />}
      {canEdit && (
        <button className="ico edit" onClick={onEdit} aria-label={`Edit or delete ${sound.title}`}>
          <PencilIcon />
        </button>
      )}
      <button
        className={`ico star${favorite ? ' on' : ''}`}
        onClick={onFavorite}
        aria-pressed={favorite}
        aria-label={`${favorite ? 'Unfavorite' : 'Favorite'} ${sound.title}`}
      >
        <StarIcon />
      </button>
    </div>
  );
}
