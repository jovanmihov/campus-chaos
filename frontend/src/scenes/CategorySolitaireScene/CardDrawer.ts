import Phaser from 'phaser';
import { CATEGORIES, COLUMNS, DIFFICULTIES, type Card, type Difficulty, type Pile } from '../../categorySolitaire';
import { SCALE } from '../../display';
import {
  BACK_COLOR,
  BACK_INNER,
  BOTTOM_MARGIN,
  CARD_H,
  CARD_W,
  CATEGORY_COLOR,
  CATEGORY_EDGE,
  CATEGORY_NAME_H,
  CATEGORY_STEP,
  DOT_RADIUS,
  DOTS_H,
  DOWN_STEP,
  FACE_COLOR,
  FACE_EDGE,
  INFO_TEXT,
  INK_COLOR,
  PAD,
  RADIUS,
  SELECTED_COLOR,
  SHADOW,
  SLOT_COLOR,
  SUBLABEL_STEP,
  TABLEAU_Y,
  TOP_Y,
  UP_STEP,
  cardText,
} from './layout';

export interface CardOptions {
  onClick: () => void;
  onRightClick?: () => void;
  covered?: boolean;
  /** Pieces stacked on a category card in a column. */
  stacked?: number;
  selected?: boolean;
  hand?: boolean;
  badge?: string;
}

/** Draws cards, piles and menus into `board`. Knows nothing about the rules; callers pass in what to draw and the click handlers. */
export default class CardDrawer {
  board: Phaser.GameObjects.Container;
  private readonly gap: number;

  constructor(private readonly scene: Phaser.Scene) {
    this.board = scene.add.container();
    // The top row (stock, waste, foundations) uses the same COLUMNS slots as the tableau
    this.gap = (scene.scale.width - COLUMNS * CARD_W) / (COLUMNS + 1);
  }

  /** Throws away everything drawn so far. */
  reset(): void {
    this.board.destroy();
    this.board = this.scene.add.container();
  }

  slotX(slot: number): number {
    return this.gap + slot * (CARD_W + this.gap);
  }

  // --- Primitives ---

  /** Scales `text` down until it fits, then adds it to the board. */
  private fit(text: Phaser.GameObjects.Text, maxWidth: number, maxHeight = Infinity): Phaser.GameObjects.Text {
    text.setScale(Math.min(1, maxWidth / text.width, maxHeight / text.height));
    this.board.add(text);
    return text;
  }

  private text(x: number, y: number, label: string, style: Phaser.Types.GameObjects.Text.TextStyle): Phaser.GameObjects.Text {
    return this.scene.add.text(x, y, label, style);
  }

  private drawBox(x: number, y: number, fill: number, edge: number, shadow = true): void {
    const g = this.scene.add.graphics();
    if (shadow) g.fillStyle(0x000000, 0.3).fillRoundedRect(x + SHADOW / 2, y + SHADOW, CARD_W, CARD_H, RADIUS);
    g.fillStyle(fill, 1).fillRoundedRect(x, y, CARD_W, CARD_H, RADIUS);
    g.lineStyle(SCALE / 2, edge, 1).strokeRoundedRect(x, y, CARD_W, CARD_H, RADIUS);
    this.board.add(g);
  }

  private innerFrame(x: number, y: number): void {
    const g = this.scene.add.graphics().lineStyle(SCALE / 2, BACK_INNER, 1);
    g.strokeRoundedRect(x + PAD, y + PAD, CARD_W - 2 * PAD, CARD_H - 2 * PAD, RADIUS / 2);
    this.board.add(g);
  }

  private outline(x: number, y: number, color: number): void {
    const g = this.scene.add.graphics();
    g.lineStyle(4 * SCALE, color, 0.25).strokeRoundedRect(x - SCALE, y - SCALE, CARD_W + 2 * SCALE, CARD_H + 2 * SCALE, RADIUS + SCALE);
    g.lineStyle(SCALE, color, 1).strokeRoundedRect(x, y, CARD_W, CARD_H, RADIUS);
    this.board.add(g);
  }

  private hitZone(x: number, y: number, onClick: () => void, hand = true, onRightClick?: () => void): void {
    this.board.add(
      this.scene.add
        .zone(x, y, CARD_W, CARD_H)
        .setOrigin(0)
        .setInteractive({ useHandCursor: hand })
        .on('pointerdown', (pointer: Phaser.Input.Pointer) => (pointer.rightButtonDown() ? onRightClick?.() : onClick()))
    );
  }

  // --- Cards and piles ---

  drawCard(x: number, y: number, card: Card, o: CardOptions): void {
    const cx = x + CARD_W / 2;
    const inner = CARD_W - 2 * PAD;
    if (!card.faceUp) {
      this.drawBox(x, y, BACK_COLOR, BACK_INNER, !o.covered);
      this.innerFrame(x, y);
      if (!o.covered) this.board.add(this.text(cx, y + CARD_H / 2, '✦', cardText(16, '#6b5aa6')).setOrigin(0.5));
      if (o.badge) this.fit(this.text(cx, y + CARD_H - 2 * PAD, o.badge, cardText(7, '#e8e4f5', true)).setOrigin(0.5, 1), inner);
    } else if (card.isCategory) {
      this.drawBox(x, y, CATEGORY_COLOR, CATEGORY_EDGE, !o.covered);
      // One dot per piece along the top edge: filled = stacked on this card, hollow = still missing
      const total = CATEGORIES[card.category].length;
      const spacing = Math.min(5 * SCALE, inner / total);
      const dotY = y + DOTS_H / 2;
      const name = this.text(cx, y + DOTS_H, card.label, { ...cardText(7, '#1c172e', true), wordWrap: { width: inner } });
      this.fit(name.setOrigin(0.5, 0), inner, CATEGORY_NAME_H);
      const dots = this.scene.add.graphics();
      for (let i = 0; i < total; i++) {
        const dotX = cx + (i - (total - 1) / 2) * spacing;
        if (i < (o.stacked ?? 0)) dots.fillStyle(INK_COLOR, 1).fillCircle(dotX, dotY, DOT_RADIUS);
        dots.lineStyle(SCALE / 2, INK_COLOR, 1).strokeCircle(dotX, dotY, DOT_RADIUS);
      }
      this.board.add(dots);
      if (!o.covered) {
        this.board.add(this.text(cx, y + CARD_H * 0.55, '★', cardText(22, '#c99a00')).setOrigin(0.5));
        this.board.add(this.text(cx, y + CARD_H - PAD, `${total} pieces`, cardText(6, '#7a5c00')).setOrigin(0.5, 1));
      }
    } else {
      // Text after a line break is drawn small underneath, like the x→a under lim
      const [main, sub] = card.label.split('\n');
      this.drawBox(x, y, FACE_COLOR, FACE_EDGE, !o.covered);
      const top = this.fit(this.text(cx, y + PAD, main, cardText(8)).setOrigin(0.5, 0), inner, UP_STEP - PAD);
      if (sub) this.fit(this.text(cx, top.y + top.displayHeight - SCALE, sub, cardText(5)).setOrigin(0.5, 0), inner);
      if (!o.covered) {
        const big = this.fit(this.text(cx, y + CARD_H * (sub ? 0.5 : 0.55), main, cardText(14, '#1c172e', true)).setOrigin(0.5), inner);
        if (sub) this.fit(this.text(cx, big.y + big.displayHeight / 2 - 2 * SCALE, sub, cardText(8)).setOrigin(0.5, 0), inner);
      }
    }
    if (o.selected) this.outline(x, y, SELECTED_COLOR);
    this.hitZone(x, y, o.onClick, o.hand ?? true, o.onRightClick);
  }

  /** A column of the tableau, fanned downwards. `options` gives each card's click handlers and state. */
  drawColumn(x: number, column: Card[], options: (card: Card, index: number) => CardOptions): void {
    const steps = column
      .slice(0, -1)
      .map((card) => (!card.faceUp ? DOWN_STEP : card.isCategory ? CATEGORY_STEP : card.label.includes('\n') ? SUBLABEL_STEP : UP_STEP));
    const down = steps.reduce((sum, step, i) => sum + (column[i].faceUp ? 0 : step), 0);
    const up = steps.reduce((sum, step) => sum + step, 0) - down;
    // Long stacks squeeze their face-up cards so they stay on screen
    const maxHeight = this.scene.scale.height - BOTTOM_MARGIN - TABLEAU_Y;
    const squeeze = up ? Math.min(1, (maxHeight - CARD_H - down) / up) : 1;
    let y = TABLEAU_Y;
    column.forEach((card, index) => {
      this.drawCard(x, y, card, options(card, index));
      y += (steps[index] ?? 0) * (card.faceUp ? squeeze : 1);
    });
  }

  drawPile(x: number, pile: Pile, onClick: () => void): void {
    const cx = x + CARD_W / 2;
    const inner = CARD_W - 2 * PAD;
    this.drawBox(x, TOP_Y, CATEGORY_COLOR, CATEGORY_EDGE);
    const name = this.text(cx, TOP_Y + PAD, pile.category, { ...cardText(7, '#1c172e', true), wordWrap: { width: inner } });
    this.fit(name.setOrigin(0.5, 0), inner, CARD_H * 0.35);
    this.board.add(this.text(cx, TOP_Y + CARD_H * 0.58, `${pile.count}/${pile.total}`, cardText(16, '#1c172e', true)).setOrigin(0.5));
    this.hitZone(x, TOP_Y, onClick);
  }

  drawSlot(x: number, y: number, label: string, onClick: () => void, size = 7): void {
    const g = this.scene.add.graphics();
    g.fillStyle(0x000000, 0.18).fillRoundedRect(x, y, CARD_W, CARD_H, RADIUS);
    g.lineStyle(SCALE / 2, SLOT_COLOR, 0.5).strokeRoundedRect(x, y, CARD_W, CARD_H, RADIUS);
    this.board.add(g);
    this.board.add(this.text(x + CARD_W / 2, y + CARD_H / 2, label, cardText(size, '#8fb8a3')).setOrigin(0.5));
    this.hitZone(x, y, onClick);
  }

  /** Draws the just-completed pile again over its now-empty slot and fades it away. */
  fadeOutPile(slot: number, category: string): void {
    // drawPile draws into this.board, so lend it a separate container for the copy
    const board = this.board;
    const ghost = (this.board = this.scene.add.container().setDepth(5));
    const total = CATEGORIES[category].length;
    this.drawPile(this.slotX(slot + 2), { category, count: total, total }, () => {});
    this.board = board;
    ghost.each((o: Phaser.GameObjects.GameObject) => o.disableInteractive());
    this.scene.tweens.add({ targets: ghost, alpha: 0, y: -10 * SCALE, duration: 700, ease: 'Quad.easeIn', onComplete: () => ghost.destroy() });
  }

  // --- Screens ---

  /** The four difficulty choices in the middle four card slots. */
  drawDifficultyMenu(onPick: (difficulty: Difficulty) => void): void {
    const cx = this.scene.scale.width / 2;
    this.board.add(this.text(cx, TOP_Y + CARD_H * 0.35, 'Category Solitaire', cardText(18, '#ffd23f', true)).setOrigin(0.5));
    this.board.add(this.text(cx, TOP_Y + CARD_H * 0.75, 'Pick a difficulty', { ...INFO_TEXT, fontSize: `${9 * SCALE}px`, color: '#a7d8bd' }).setOrigin(0.5));

    const total = Object.keys(CATEGORIES).length;
    const inner = CARD_W - 3 * PAD;
    Object.entries(DIFFICULTIES).forEach(([difficulty, share], i) => {
      const x = this.slotX(i + 1);
      const mid = x + CARD_W / 2;
      this.drawBox(x, TABLEAU_Y, BACK_COLOR, BACK_INNER);
      this.innerFrame(x, TABLEAU_Y);
      this.fit(this.text(mid, TABLEAU_Y + CARD_H * 0.3, '★'.repeat(i + 1), cardText(9, '#ffd23f')).setOrigin(0.5), inner);
      this.fit(this.text(mid, TABLEAU_Y + CARD_H * 0.5, difficulty, cardText(11, '#ffffff', true)).setOrigin(0.5), inner);
      this.fit(this.text(mid, TABLEAU_Y + CARD_H * 0.68, `${Math.ceil(total * share)} categories`, cardText(6, '#c9bfe8')).setOrigin(0.5), inner);
      this.hitZone(x, TABLEAU_Y, () => onPick(difficulty as Difficulty));
    });
  }

  /** Dims the table and shows the win message on top of everything. */
  drawWinBanner(moves: number): void {
    const { width, height } = this.scene.scale;
    this.scene.add.rectangle(0, 0, width, height, 0x000000, 0.55).setOrigin(0).setDepth(10).setInteractive();
    const w = 200 * SCALE;
    const h = 70 * SCALE;
    this.scene.add
      .graphics()
      .setDepth(10)
      .fillStyle(BACK_COLOR, 1)
      .fillRoundedRect((width - w) / 2, (height - h) / 2, w, h, RADIUS * 2)
      .lineStyle(SCALE, CATEGORY_COLOR, 1)
      .strokeRoundedRect((width - w) / 2, (height - h) / 2, w, h, RADIUS * 2);
    this.text(width / 2, height / 2, `★ All categories cleared! ★\n${moves} moves`, cardText(14, '#ffd23f', true)).setOrigin(0.5).setDepth(10);
  }
}
