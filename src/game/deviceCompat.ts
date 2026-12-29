export type DevicePlatform = 'tv' | 'wii' | 'mobile' | 'desktop';

export interface DeviceProfile {
  platform: DevicePlatform;
  isTv: boolean;
  isWii: boolean;
  isMobile: boolean;
  supportsPointerLock: boolean;
  needsOverscanPadding: boolean;
}

const TV_UA_RE =
  /smart-?tv|smarttv|googletv|appletv|hbbtv|pov_tv|netcast\.tv|webos|web0s|tizen|viera|aquos|bravia|philipstv|roku|aft[a-z0-9]+|fire\s?tv|crkey|chromecast|android\s*tv|playstation|xbox|nintendo\s*switch/i;

const WII_UA_RE = /nintendo\s*wiiu?|wii\s*u|wii\b|opera.*nintendo/i;

const MOBILE_UA_RE = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile/i;

export function detectDevicePlatform(ua?: string, hasCoarsePointer = false): DevicePlatform {
  const agent =
    ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');

  if (WII_UA_RE.test(agent)) {
    return 'wii';
  }
  if (TV_UA_RE.test(agent)) {
    return 'tv';
  }
  if (MOBILE_UA_RE.test(agent) || (hasCoarsePointer && typeof window !== 'undefined' && window.innerWidth <= 1024)) {
    return 'mobile';
  }
  return 'desktop';
}

export function getDeviceProfile(): DeviceProfile {
  const coarse =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const platform = detectDevicePlatform(undefined, coarse);
  return {
    platform,
    isTv: platform === 'tv',
    isWii: platform === 'wii',
    isMobile: platform === 'mobile',
    supportsPointerLock: platform === 'desktop',
    needsOverscanPadding: platform === 'tv' || platform === 'wii',
  };
}

/**
 * Normalizes keyboard codes for older Smart TV, Wii, and Wii U browsers
 * where `KeyboardEvent.code` may be empty and only `key` / `keyCode` is populated.
 */
export function resolveInputCode(e: { code?: string; key?: string; keyCode?: number }): string {
  if (e.code && e.code.length > 0) return e.code;

  switch (e.key) {
    case 'ArrowUp':
    case 'Up':
      return 'ArrowUp';
    case 'ArrowDown':
    case 'Down':
      return 'ArrowDown';
    case 'ArrowLeft':
    case 'Left':
      return 'ArrowLeft';
    case 'ArrowRight':
    case 'Right':
      return 'ArrowRight';
    case 'Enter':
      return 'Enter';
    case ' ':
      return 'Space';
    case 'Escape':
    case 'Esc':
      return 'Escape';
    case 'Backspace':
    case 'GoBack':
    case 'BrowserBack':
      return 'Backspace';
    case '1':
      return 'Digit1';
    case '2':
      return 'Digit2';
    case '+':
    case '=':
      return 'Equal';
    case '-':
      return 'Minus';
    default:
      break;
  }

  switch (e.keyCode) {
    case 8:
    case 461: // LG WebOS Back
    case 10009: // Samsung Tizen Return
      return 'Backspace';
    case 13:
      return 'Enter';
    case 27:
      return 'Escape';
    case 32:
      return 'Space';
    case 37:
      return 'ArrowLeft';
    case 38:
      return 'ArrowUp';
    case 39:
      return 'ArrowRight';
    case 40:
      return 'ArrowDown';
    case 49: // Wii 1
      return 'Digit1';
    case 50: // Wii 2
      return 'Digit2';
    case 175: // Wii Plus / Vol+
    case 187:
      return 'Equal';
    case 176: // Wii Minus / Vol-
    case 189:
      return 'Minus';
    case 67:
      return 'KeyC';
    case 69:
      return 'KeyE';
    case 70:
      return 'KeyF';
    case 72:
      return 'KeyH';
    case 76:
      return 'KeyL';
    case 80:
      return 'KeyP';
    case 81:
      return 'KeyQ';
    case 82:
      return 'KeyR';
    case 87:
      return 'KeyW';
    case 65:
      return 'KeyA';
    case 83:
      return 'KeyS';
    case 68:
      return 'KeyD';
    default:
      return '';
  }
}

/**
 * Moves focus between visible buttons/inputs inside the active dialog or page
 * when navigating with a TV remote D-Pad, Wii D-Pad, or controller D-Pad.
 */
export function moveSpatialFocus(direction: 'up' | 'down' | 'left' | 'right'): boolean {
  if (typeof document === 'undefined') return false;
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter(
    (el) => el.offsetParent !== null
  );
  const scope: ParentNode = dialogs.length > 0 ? dialogs[dialogs.length - 1] : document;
  const candidates = Array.from(
    scope.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.offsetParent !== null;
  });
  if (candidates.length === 0) return false;

  const active = document.activeElement as HTMLElement | null;
  const activeIdx = active ? candidates.indexOf(active) : -1;
  if (activeIdx === -1) {
    candidates[0].focus();
    return true;
  }

  const cur = candidates[activeIdx].getBoundingClientRect();
  const cx = cur.left + cur.width / 2;
  const cy = cur.top + cur.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < candidates.length; i++) {
    if (i === activeIdx) continue;
    const el = candidates[i];
    const r = el.getBoundingClientRect();
    const tx = r.left + r.width / 2;
    const ty = r.top + r.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let ortho = 0;
    if (direction === 'right') {
      if (dx <= 6) continue;
      primary = dx;
      ortho = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -6) continue;
      primary = -dx;
      ortho = Math.abs(dy);
    } else if (direction === 'down') {
      if (dy <= 6) continue;
      primary = dy;
      ortho = Math.abs(dx);
    } else {
      if (dy >= -6) continue;
      primary = -dy;
      ortho = Math.abs(dx);
    }
    const score = primary + ortho * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  if (!best) {
    const fallbackIdx =
      direction === 'right' || direction === 'down'
        ? (activeIdx + 1) % candidates.length
        : (activeIdx - 1 + candidates.length) % candidates.length;
    best = candidates[fallbackIdx];
  }
  best.focus();
  best.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  return true;
}
