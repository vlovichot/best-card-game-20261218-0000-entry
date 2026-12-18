// Ember Duel card pool. Every card is plain data: cost in ember, a suit glyph
// for the face, and an effect the engine in game.js knows how to resolve.
'use strict';

const CARD_TYPES = {
  strike: { name: 'Ember Strike', suit: '♠', kind: 'attack', cost: 1, value: 6,
            text: 'Deal 6 damage.' },
  heavy:  { name: 'Cinder Maul', suit: '♣', kind: 'attack', cost: 2, value: 11,
            text: 'Deal 11 damage. Slow, but it lands like a falling roof.' },
  jab:    { name: 'Spark Jab', suit: '♠', kind: 'attack', cost: 0, value: 3,
            text: 'Deal 3 damage. Free — keep the pressure on.' },
  guard:  { name: 'Ashen Guard', suit: '♥', kind: 'guard', cost: 1, value: 8,
            text: 'Gain 8 block. Block absorbs damage until your next turn.' },
  wall:   { name: 'Kiln Wall', suit: '♥', kind: 'guard', cost: 2, value: 14,
            text: 'Gain 14 block.' },
  kindle: { name: 'Kindle', suit: '♦', kind: 'burn', cost: 1, value: 4,
            text: 'Deal 4 damage and set the rival burning for 2 a turn.' },
  pyre:   { name: 'Pyre Song', suit: '♦', kind: 'burn', cost: 2, value: 6,
            text: 'Deal 6 damage and set the rival burning for 3 a turn.' },
  mend:   { name: 'Warm Ashes', suit: '♥', kind: 'mend', cost: 2, value: 7,
            text: 'Heal 7 health. The fire remembers you kindly.' },
  stoke:  { name: 'Stoke', suit: '♦', kind: 'draw', cost: 1, value: 2,
            text: 'Draw 2 cards and gain 1 ember.' },
};

// One duelist's deck: 20 cards, attack-leaning so games end in a few turns.
const DECK_RECIPE = [
  'strike', 'strike', 'strike', 'strike',
  'jab', 'jab', 'jab',
  'heavy', 'heavy',
  'guard', 'guard', 'guard',
  'wall',
  'kindle', 'kindle',
  'pyre',
  'mend', 'mend',
  'stoke', 'stoke',
];

function buildDeck() {
  const deck = DECK_RECIPE.map((id) => ({ id, ...CARD_TYPES[id] }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
