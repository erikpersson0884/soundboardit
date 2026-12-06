import logoMark from '../assets/logo-mark.svg';
import type { User } from '../types';
import { PlusIcon, StopIcon, VolumeIcon } from './icons';

interface Props {
  user: User | null;
  authReady: boolean;
  isPlaying: boolean;
  volume: number;
  onVolume: (v: number) => void;
  onStopAll: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onAdd: () => void;
}

export function TopBar({ user, authReady, isPlaying, volume, onVolume, onStopAll, onSignIn, onSignOut, onAdd }: Props) {
  return (
    <header className="top">
      <div className="brand">
        Soundboard
        <img src={logoMark} alt="" />
      </div>

      {isPlaying && (
        <button className="btn stop" onClick={onStopAll}>
          <StopIcon />
          Stop All
        </button>
      )}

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
