import type { ReactNode } from 'react';

const Svg = ({ children, fill }: { children: ReactNode; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={fill ? 'filled' : undefined}>
    {children}
  </svg>
);

export const StarIcon = () => (
  <Svg>
    <path d="M12 3l2.8 5.9 6.2.8-4.6 4.3 1.2 6.3L12 17.3 6.4 20.3l1.2-6.3L3 9.7l6.2-.8z" />
  </Svg>
);
export const PencilIcon = () => (
  <Svg>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="M13.5 6.5l4 4" />
  </Svg>
);
export const SearchIcon = () => (
  <Svg>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </Svg>
);
export const PlusIcon = () => (
  <Svg>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const CloseIcon = () => (
  <Svg>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);
export const StopIcon = () => (
  <Svg fill>
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </Svg>
);
export const PlayIcon = () => (
  <Svg fill>
    <path d="M7 5l12 7-12 7z" />
  </Svg>
);
export const UploadIcon = () => (
  <Svg>
    <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
  </Svg>
);
export const VolumeIcon = () => (
  <Svg>
    <path d="M4 9v6h4l5 4V5L8 9z" />
    <path d="M16.5 8.5a5 5 0 010 7" />
  </Svg>
);
export const OverlapIcon = () => (
  <Svg>
    <rect x="3" y="3" width="12" height="12" rx="2" />
    <rect x="9" y="9" width="12" height="12" rx="2" />
  </Svg>
);
