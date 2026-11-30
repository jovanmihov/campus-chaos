export const CATEGORIES: Record<string, string[]> = {
    Итерација: ['for', 'while', 'do…while', 'forEach', 'рекурзија'],
    Разгранување: ['if', 'else', 'switch', 'case', '?:'],
    'Дефиниции на типови': ['class', 'struct', 'interface', 'enum'],
    'Примитивни типови': ['int', 'float', 'bool', 'char', 'double'],
    'Структури': ['низа', 'куп', 'ред', 'дрво', 'граф'],
    Пристапност: ['public', 'private', 'protected'],
    Исклучоци: ['try', 'catch', 'finally', 'throw'],
    'O(...)': ['1', 'log n', 'n', 'n²', '2ⁿ'],
    'Алгоритми во граф': ['BFS', 'DFS', 'Дјикстра', 'A*', 'Крушкал'],
    'Алгоритми за подредување': ['bubble', 'quick', 'insertion', 'selection', 'stalin', 'bogo'],
    'Бит операции': ['&', '|', '^', '<<', '>>'],
    'HTTP методи': ['GET', 'POST', 'PUT', 'PATCH'],
    SQL: ['SELECT', 'WHERE', 'JOIN', 'GROUP BY', 'ORDER BY'],
    Јазици: ['Python', 'JavaScript', 'C++', 'Java', 'Assembly'],
    Калкулус: ['d/dx', '∫', 'lim\nx→a', 'Σ'],
    Тригонометрија: ['sin', 'cos', 'tan', 'cot', 'sec'],
    'Бројни множества': ['ℕ', 'ℤ', 'ℚ', 'ℝ', 'ℂ'],
    'Математички константи': ['π', 'e', 'φ', 'i'],
    Логика: ['∀', '∃', '¬', '⇒', '⇔'],
    'Операции со множества': ['∪', '∩', '∖', '𝒫(A)'],
    Матрици: ['det', 'ранг', 'Aᵀ', 'A⁻¹'],
    Дистрибуции: ['нормална', 'поасонова', 'биномна', 'рамномерна', 'експоненцијална'],
};

/** Share of all categories each difficulty deals. */
export const DIFFICULTIES = { Easy: 1 / 4, Medium: 1 / 2, Hard: 3 / 4, Impossible: 1 };
export type Difficulty = keyof typeof DIFFICULTIES;

export const COLUMNS = 6;
export const FOUNDATIONS = 4;

export interface Card {
  category: string;
  label: string;
  isCategory: boolean;
  faceUp: boolean;
}

export interface Pile {
  category: string;
  count: number;
  total: number;
}

export interface Game {
  stock: Card[];
  waste: Card[];
  columns: Card[][];
  foundations: (Pile | null)[];
  categories: number;
  cleared: number;
  moves: number;
}

export type From = { pile: 'waste' } | { pile: 'column'; column: number; index: number };
export type To = { pile: 'column'; column: number } | { pile: 'foundation'; slot: number };

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function deal(difficulty: Difficulty): Game {
  const all = Object.entries(CATEGORIES);
  const categories = shuffle(all).slice(0, Math.ceil(all.length * DIFFICULTIES[difficulty]));
  const cards = shuffle(
    categories.flatMap(([category, pieces]) => [
      { category, label: category, isCategory: true, faceUp: false },
      ...pieces.map((label) => ({ category, label, isCategory: false, faceUp: false })),
    ])
  );
  const columns = Array.from({ length: COLUMNS }, (_, i) => cards.splice(0, i + 1));
  columns.forEach((column) => (column[column.length - 1].faceUp = true));
  return {
    stock: cards,
    waste: [],
    columns,
    foundations: Array<Pile | null>(FOUNDATIONS).fill(null),
    categories: categories.length,
    cleared: 0,
    moves: 0,
  };
}

/** Turns the next stock card onto the waste, or flips the waste back into the stock once it runs out. */
export function draw(game: Game): void {
  const card = game.stock.pop();
  if (card) {
    card.faceUp = true;
    game.waste.push(card);
  } else if (game.waste.length) {
    game.stock = game.waste.reverse();
    game.stock.forEach((c) => (c.faceUp = false));
    game.waste = [];
  } else {
    return;
  }
  game.moves++;
}

/** The cards that would move: the waste's top card, or a column's cards from `index` down if they share a category. */
export function picked(game: Game, from: From): Card[] {
  if (from.pile === 'waste') return game.waste.slice(-1);
  const cards = game.columns[from.column].slice(from.index);
  return cards.length && cards.every((c) => c.faceUp && c.category === cards[0].category) ? cards : [];
}

export function canMove(game: Game, from: From, to: To): boolean {
  const cards = picked(game, from);
  if (!cards.length) return false;
  const { category } = cards[0];
  if (to.pile === 'column') {
    if (from.pile === 'column' && from.column === to.column) return false;
    const top = game.columns[to.column].at(-1);
    // Category cards only go into an empty column; pieces stack on their own category
    return !top || (top.category === category && !cards.some((c) => c.isCategory));
  }
  const pile = game.foundations[to.slot];
  const categoryCards = cards.filter((c) => c.isCategory).length;
  // An empty foundation starts with its category card; after that it only takes that category's pieces
  if (!pile) return cards[0].isCategory && categoryCards === 1;
  return pile.category === category && categoryCards === 0;
}

/** Where a right-click sends `from`: its category's pile, or a free slot for a category card. -1 if none. */
export function foundationFor(game: Game, from: From): number {
  return game.foundations.findIndex((_, slot) => canMove(game, from, { pile: 'foundation', slot }));
}

export function move(game: Game, from: From, to: To): boolean {
  if (!canMove(game, from, to)) return false;
  const cards = from.pile === 'waste' ? game.waste.splice(-1) : game.columns[from.column].splice(from.index);
  if (from.pile === 'column') {
    const top = game.columns[from.column].at(-1);
    if (top) top.faceUp = true;
  }
  if (to.pile === 'column') {
    game.columns[to.column].push(...cards);
  } else {
    const { category } = cards[0];
    const pile = (game.foundations[to.slot] ??= { category, count: 0, total: CATEGORIES[category].length });
    pile.count += cards.filter((c) => !c.isCategory).length;
    if (pile.count === pile.total) {
      game.foundations[to.slot] = null;
      game.cleared++;
    }
  }
  game.moves++;
  return true;
}

export function isWon(game: Game): boolean {
  return game.cleared === game.categories;
}
