/**
 * A stats spot's mark as a line drawing in the ink of the words beside it, so it reads in the page's day and
 * night alike. Each is a sketch of the icon the watch draws for the same reading.
 */

import type { MarkKind } from '../spot-row/spot-row';
import './spot-mark.component.scss';

/**
 * The mark.
 *
 * @param props Which mark.
 * @return The drawing, hidden from a screen reader, since the words beside it say what it is.
 */
export function SpotMark({ kind }: { kind: MarkKind }) {
  return (
    <svg class={'spot-mark is-' + kind} viewBox="0 0 24 24" aria-hidden="true">
      {kind === 'thermometer' && (
        <>
          <path d="M10 4a2 2 0 0 1 4 0v10.5a4 4 0 1 1-4 0z" />
          <path d="M12 9v8" />
        </>
      )}
      {kind === 'heart' && <path d="M12 20C5 15 3 11.5 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5c0 3-2 6.5-9 11.5z" />}
      {kind === 'feet' && (
        <>
          <ellipse cx="7.5" cy="8" rx="3" ry="4.5" />
          <circle cx="7.5" cy="16" r="2" />
          <ellipse cx="16.5" cy="6" rx="3" ry="4" />
          <circle cx="16.5" cy="13.5" r="2" />
        </>
      )}
      {kind === 'battery' && (
        <>
          <rect x="3" y="7" width="16" height="10" rx="2" />
          <path d="M22 10.5v3M7 10v4M10.5 10v4" />
        </>
      )}
      {kind === 'weather' && <path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z" />}
      {kind === 'calendar' && (
        <>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M4 10h16M9 3v4M15 3v4" />
        </>
      )}
      {kind === 'music' && (
        <>
          <path d="M9 18V5l11-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="17" cy="16" r="3" />
        </>
      )}
      {kind === 'finance' && <path d="M3 20h18M4 16l5-5 4 3 7-7M15 7h5v5" />}
      {kind === 'humidity' && <path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" />}
      {kind === 'wind' && <path d="M3 8h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 18h7" />}
      {kind === 'uv' && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
        </>
      )}
      {kind === 'rain' && <path d="M3 12a9 9 0 0 1 18 0zM12 12v7a2 2 0 0 0 4 0" />}
      {kind === 'pressure' && (
        <>
          <path d="M4 17a8 8 0 1 1 16 0" />
          <path d="M12 17l4-5M4 17h16" />
        </>
      )}
      {kind === 'dew' && (
        <>
          <path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" />
          <path d="M9 15h6" />
        </>
      )}
      {kind === 'sunrise' && (
        <>
          <path d="M6 17a6 6 0 0 1 12 0M3 17h18M3 21h18" />
          <path d="M12 3v6M9 6l3-3 3 3" />
        </>
      )}
      {kind === 'sunset' && (
        <>
          <path d="M6 17a6 6 0 0 1 12 0M3 17h18M3 21h18" />
          <path d="M12 3v6M9 6l3 3 3-3" />
        </>
      )}
      {kind === 'sleep' && <path d="M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5z" />}
      {kind === 'calories' && <path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-1 3-3 4-3 6-1-1-1.5-2-1.5-3C7 10 6 12.5 6 15a6 6 0 0 0 6 6z" />}
      {kind === 'active' && (
        <>
          <circle cx="12" cy="13" r="7.5" />
          <path d="M12 13V9M10 3h4M12 3v2.5" />
        </>
      )}
      {kind === 'alarm' && (
        <>
          <circle cx="12" cy="13" r="7" />
          <path d="M12 9v4l2.5 2M3 5.5 6 3M21 5.5 18 3" />
        </>
      )}
      {kind === 'generic' && (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle class="spot-mark-dot" cx="12" cy="12" r="2.5" />
        </>
      )}
    </svg>
  );
}
