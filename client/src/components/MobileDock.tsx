import { OverlapIcon, PlusIcon, StopIcon, VolumeIcon } from './icons';

interface Props {
  volume: number;
  onVolume: (volume: number) => void;
  overlap: boolean;
  onOverlap: (overlap: boolean) => void;
  isPlaying: boolean;
  canAdd: boolean;
  onAdd: () => void;
  onStopAll: () => void;
}

export function MobileDock({ volume, onVolume, overlap, onOverlap, isPlaying, canAdd, onAdd, onStopAll }: Props) {
  return (
    <div className="mobile-dock">
      {isPlaying ? (
        <button className="dock-action dock-stop" onClick={onStopAll}>
          <StopIcon />
          Stop
        </button>
      ) : canAdd ? (
        <button className="dock-action dock-add" onClick={onAdd} aria-label="Add sound">
          <PlusIcon />
          Add
        </button>
      ) : null}
      <label className="dock-volume">
        <VolumeIcon />
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          onChange={(event) => onVolume(Number(event.target.value))}
          aria-label="Master volume"
        />
      </label>
      <button
        className={`dock-overlap${overlap ? ' on' : ''}`}
        onClick={() => onOverlap(!overlap)}
        aria-pressed={overlap}
        aria-label="Overlap sounds"
      >
        <OverlapIcon />
        <span>Overlap</span>
      </button>
    </div>
  );
}
