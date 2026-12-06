import { useEffect, useId, useRef, useState } from 'react';
import logoMark from '../assets/logo-mark.svg';
import type { User } from '../types';
import { PlusIcon, StopIcon, VolumeIcon } from './icons';

interface Props {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isPlaying: boolean;
  volume: number;
  onVolume: (v: number) => void;
  onStopAll: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onAdd: () => void;
  onManageCategories: () => void;
}

export function TopBar({ user, authReady, isAdmin, isPlaying, volume, onVolume, onStopAll, onSignIn, onSignOut, onAdd, onManageCategories }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !profileRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        avatarRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="top">
      <div className="brand">
        <span className="brand-desktop">Soundboard</span>
        <img src={logoMark} alt="" />
        <span className="brand-mobile">soundboard<span>IT</span></span>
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
            <div
              className="profile"
              ref={profileRef}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
              }}
            >
              <button
                ref={avatarRef}
                className="avatar"
                onClick={() => setMenuOpen((open) => !open)}
                title={`Signed in as ${user.name}`}
                aria-label={`Account options for ${user.name}`}
                aria-expanded={menuOpen}
                aria-controls={menuId}
              >
                {user.name.charAt(0).toUpperCase()}
                {user.picture && (
                  <img
                    key={user.picture}
                    src={user.picture}
                    alt=""
                    onError={(event) => {
                      console.warn('Could not load profile picture.');
                      event.currentTarget.hidden = true;
                    }}
                  />
                )}
              </button>
              {menuOpen && (
                <div className="profile-menu" id={menuId}>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onManageCategories();
                      }}
                    >
                      Manage categories
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <button className="btn light" onClick={onSignIn}>
            Sign in<span className="sign-in-provider"> with Gamma</span>
          </button>
        ))}
    </header>
  );
}
