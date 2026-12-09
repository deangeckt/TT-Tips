import type { JSX } from 'preact';
import type { PlayerPos } from '../../engine/scene.ts';
import type { ThemeId } from '../../store/storage.ts';
import type { Camera, CameraSpec } from '../court/camera.ts';

/**
 * A theme is purely cosmetic: camera + SVG pieces + CSS (scoped by [data-theme]).
 * Geometry, tiles, paths, text and interaction are identical for every theme.
 */
export interface PlayerProps {
  cam: Camera;
  pos: PlayerPos;
  label: string;
  /** current hitter */
  active: boolean;
}

export interface Theme {
  id: ThemeId;
  name: string;
  blurb: string;
  camera: CameraSpec;
  /** reveal dialog text letter by letter (when motion is allowed) */
  typewriter: boolean;
  ballRadius: number;
  /** size of tile numbers relative to the default (a far camera makes them small) */
  labelScale?: number;
  Defs: () => JSX.Element | null;
  Backdrop: (p: { cam: Camera }) => JSX.Element;
  Table: (p: { cam: Camera }) => JSX.Element;
  Net: (p: { cam: Camera }) => JSX.Element;
  Player: (p: PlayerProps) => JSX.Element;
  Ball: (p: { r: number }) => JSX.Element;
}

export const THEME_META: { id: ThemeId; name: string; blurb: string }[] = [
  { id: 'retro', name: 'Retro Handheld', blurb: '4-shade green pixel world, typewriter dialog.' },
  { id: 'arena', name: 'Pro Arena', blurb: 'Blue table, red court, TV-style camera.' },
  { id: 'board', name: 'Coach\'s Board', blurb: 'Chalk on a tactics board, magnet players.' },
];
