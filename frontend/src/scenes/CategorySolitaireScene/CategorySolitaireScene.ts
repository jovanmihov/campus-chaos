import Phaser from 'phaser';
import { canMove, deal, draw, foundationFor, isWon, move, picked, type Difficulty, type From, type Game, type To } from '../../categorySolitaire';
import { startAutosave, type Tile } from '../../save';
import { setSceneControls } from '../../sceneControls';
import CardDrawer from './CardDrawer';
import { BOTTOM_MARGIN, INFO_TEXT, TABLE_COLOR, TABLEAU_Y, TOP_Y } from './layout';

export default class CategorySolitaireScene extends Phaser.Scene {
  private campusTile?: Tile;
  private solitaire!: Game;
  private drawer!: CardDrawer;
  private selected?: From;

  constructor() {
    super('CategorySolitaireScene');
  }

  init(data: { tile?: Tile; campusTile?: Tile }): void {
    this.campusTile = data.campusTile ?? data.tile;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(TABLE_COLOR);
    this.drawer = new CardDrawer(this);
    this.add
      .text(
        this.scale.width / 2,
        this.scale.height - BOTTOM_MARGIN / 2,
        'Click a card, then click where it goes  ·  right-click sends it to its category  ·  click the deck to draw',
        { ...INFO_TEXT, color: '#a7d8bd' }
      )
      .setOrigin(0.5);
    startAutosave(() => ({ scene: this.scene.key, position: this.campusTile ?? { x: -1, y: -1 } }));
    this.pickDifficulty();
  }

  private backButton() {
    return { label: '< Back to campus', onClick: () => this.scene.start('CampusScene', { tile: this.campusTile }) };
  }

  private pickDifficulty(): void {
    this.drawer.reset();
    this.drawer.drawDifficultyMenu((difficulty) => this.newDeal(difficulty));
    setSceneControls(this, [this.backButton()]);
  }

  private newDeal(difficulty: Difficulty): void {
    this.solitaire = deal(difficulty);
    this.selected = undefined;
    this.render();
  }

  private render(): void {
    const { solitaire: game, drawer } = this;
    drawer.reset();

    const stockTop = game.stock.at(-1);
    if (stockTop) drawer.drawCard(drawer.slotX(0), TOP_Y, stockTop, { onClick: () => this.clickStock(), badge: `${game.stock.length}` });
    else drawer.drawSlot(drawer.slotX(0), TOP_Y, game.waste.length ? '↻' : '', () => this.clickStock(), 20);

    const wasteTop = game.waste.at(-1);
    if (wasteTop) {
      drawer.drawCard(drawer.slotX(1), TOP_Y, wasteTop, {
        onClick: () => this.pickUp({ pile: 'waste' }),
        onRightClick: () => this.sendToPile({ pile: 'waste' }),
        selected: this.selected?.pile === 'waste',
      });
    } else {
      drawer.drawSlot(drawer.slotX(1), TOP_Y, '', () => this.pickUp({ pile: 'waste' }));
    }

    game.foundations.forEach((pile, slot) => {
      const to: To = { pile: 'foundation', slot };
      const x = drawer.slotX(slot + 2);
      if (pile) drawer.drawPile(x, pile, () => this.clickTarget(to));
      else drawer.drawSlot(x, TOP_Y, '★\nCategory', () => this.clickTarget(to));
    });

    const sel = this.selected;
    game.columns.forEach((column, c) => {
      const x = drawer.slotX(c);
      if (!column.length) {
        drawer.drawSlot(x, TABLEAU_Y, '', () => this.clickTarget({ pile: 'column', column: c }));
        return;
      }
      drawer.drawColumn(x, column, (card, index) => {
        const from: From = { pile: 'column', column: c, index };
        return {
          onClick: () => this.clickColumn(from),
          onRightClick: () => this.sendToPile(from),
          covered: index < column.length - 1,
          stacked: card.isCategory ? column.slice(index + 1).filter((other) => other.category === card.category).length : 0,
          selected: sel?.pile === 'column' && sel.column === c && index >= sel.index,
          hand: picked(game, from).length > 0,
        };
      });
    });

    setSceneControls(this, [
      this.backButton(),
      { label: 'New deal', onClick: () => this.pickDifficulty() },
      { label: `Cleared: ${game.cleared}/${game.categories}` },
      { label: `Moves: ${game.moves}` },
    ]);
  }

  // --- Clicks ---

  private clickStock(): void {
    this.selected = undefined;
    draw(this.solitaire);
    this.render();
  }

  private clickColumn(from: Extract<From, { pile: 'column' }>): void {
    const to: To = { pile: 'column', column: from.column };
    if (this.selected && canMove(this.solitaire, this.selected, to)) this.commit(this.selected, to);
    else this.pickUp(from);
  }

  private clickTarget(to: To): void {
    if (this.selected && canMove(this.solitaire, this.selected, to)) {
      this.commit(this.selected, to);
    } else {
      this.selected = undefined;
      this.render();
    }
  }

  private pickUp(from: From): void {
    const wasSelected = JSON.stringify(this.selected) === JSON.stringify(from);
    this.selected = !wasSelected && picked(this.solitaire, from).length ? from : undefined;
    this.render();
  }

  private sendToPile(from: From): void {
    const slot = foundationFor(this.solitaire, from);
    if (slot >= 0) {
      this.commit(from, { pile: 'foundation', slot });
    } else {
      this.selected = undefined;
      this.render();
    }
  }

  private commit(from: From, to: To): void {
    const { category } = picked(this.solitaire, from)[0];
    const cleared = this.solitaire.cleared;
    move(this.solitaire, from, to);
    this.selected = undefined;
    this.render();
    if (to.pile === 'foundation' && this.solitaire.cleared > cleared) this.drawer.fadeOutPile(to.slot, category);
    if (isWon(this.solitaire)) this.finish();
  }

  private finish(): void {
    this.drawer.drawWinBanner(this.solitaire.moves);
    this.time.delayedCall(2500, () => this.scene.start('CampusScene', { tile: this.campusTile }));
  }
}
