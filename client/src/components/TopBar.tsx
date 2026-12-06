import type { User } from '../types';
import { PlusIcon, StopIcon, VolumeIcon } from './icons';

interface Props {
  user: User | null;
  authReady: boolean;
  volume: number;
  onVolume: (v: number) => void;
  onStopAll: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onAdd: () => void;
}

export function TopBar({ user, authReady, volume, onVolume, onStopAll, onSignIn, onSignOut, onAdd }: Props) {
  return (
    <header className="top">
      <div className="brand">
        <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
          <rect x="2" y="2" width="12" height="12" rx="3" fill="#FF5A5F" />
          <rect x="16" y="2" width="12" height="12" rx="3" fill="#3B82F6" />
          <rect x="2" y="16" width="12" height="12" rx="3" fill="#10B981" />
          <rect x="16" y="16" width="12" height="12" rx="3" fill="#F59E0B" />
        </svg>
        SoundBoard
      </div>

      <button className="btn stop" onClick={onStopAll}>
        <StopIcon />
        Stop All
      </button>

      <label className="vol">
        <VolumeIcon />
        <span>Vol</span>
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          onChange={(e) => onVolume(Number(e.target.value))}
          aria-label="Master volume"
        />
      </label>

      {authReady &&
        (user ? (
          <>
            <button className="btn add" onClick={onAdd}>
              <PlusIcon />
              Add Sound
            </button>
            <button className="avatar" onClick={onSignOut} title={`Signed in as ${user.name}. Click to sign out.`} aria-label={`Sign out ${user.name}`}>
              {user.name.charAt(0).toUpperCase()}
            </button>
          </>
        ) : (
          <button className="btn light" onClick={onSignIn}>
            Sign in with Gamma
          </button>
        ))}
    </header>
  );
}
