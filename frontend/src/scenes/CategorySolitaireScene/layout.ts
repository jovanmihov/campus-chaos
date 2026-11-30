import Phaser from 'phaser';
import { SCALE } from '../../display';

export const CARD_W = 55 * SCALE;
export const CARD_H = 75 * SCALE;
export const RADIUS = 4 * SCALE;
export const PAD = 4 * SCALE;
export const SHADOW = 2 * SCALE;
export const TOP_Y = 15 * SCALE;
export const TABLEAU_Y = TOP_Y + CARD_H + 20 * SCALE;
export const BOTTOM_MARGIN = 30 * SCALE;
export const DOWN_STEP = 8 * SCALE;
export const UP_STEP = 14 * SCALE;
export const CATEGORY_NAME_H = 15 * SCALE; // room for a two-line category name
export const DOT_RADIUS = 1.5 * SCALE;
export const DOTS_H = 7 * SCALE; // the row of dots above a category card's name
export const SUBLABEL_STEP = 20 * SCALE; // room for a piece's small second line, like x→a under lim
export const CATEGORY_STEP = DOTS_H + CATEGORY_NAME_H + 2 * SCALE; // dots plus the name under them

export const TABLE_COLOR = 0x1d4a36;
export const FACE_COLOR = 0xfaf7ef;
export const FACE_EDGE = 0xcfc8b4;
export const CATEGORY_COLOR = 0xffd23f;
export const CATEGORY_EDGE = 0xc99a00;
export const BACK_COLOR = 0x3a3058;
export const BACK_INNER = 0x6b5aa6;
export const SLOT_COLOR = 0xa79fc4;
export const SELECTED_COLOR = 0x4ade80;
export const INK_COLOR = 0x1c172e;

const CARD_FONT = '"Segoe UI", system-ui, sans-serif';
export function cardText(size: number, color = '#1c172e', bold = false): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: CARD_FONT, fontSize: `${size * SCALE}px`, color, fontStyle: bold ? 'bold' : 'normal', align: 'center' };
}
export const INFO_TEXT: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'ui-monospace, Consolas, monospace',
  fontSize: `${7 * SCALE}px`,
  color: '#e8e4f5',
  align: 'center',
};
