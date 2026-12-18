// Ember Duel engine: turn-based card duel, you vs the Ash Knight (AI).
// Both duelists start at 20 health, draw 5, and get 3 ember each turn.
// Block absorbs damage and fades at the start of its owner's next turn;
// burn deals its stacks as damage at the start of the burning side's turn.
'use strict';

const MAX_HP = 20;
const HAND_SIZE = 5;
const TURN_EMBER = 3;

const $ = (id) => document.getElementById(id);

function newDuelist(name) {
  return { name, hp: MAX_HP, block: 0, burn: 0, deck: buildDeck(), hand: [], discard: [], ember: 0 };
}

let player, foe, turn, busy, over;

function drawCards(who, count) {
  for (let i = 0; i < count; i++) {
    if (who.deck.length === 0) {
      who.deck = who.discard.splice(0);
      for (let k = who.deck.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [who.deck[k], who.deck[j]] = [who.deck[j], who.deck[k]];
      }
    }
    if (who.deck.length) who.hand.push(who.deck.pop());
  }
}

function log(text) { $('log').textContent = text; }
function banner(text) { $('banner').textContent = text; }

function showPlayed(card, who) {
  const el = $('played-card');
  el.textContent = `${who === 'You' ? 'You play' : who + ' plays'} ${card.suit} ${card.name} — ${card.text}`;
  el.classList.remove('hidden');
}

function dealDamage(target, amount) {
  const absorbed = Math.min(target.block, amount);
  target.block -= absorbed;
  target.hp -= amount - absorbed;
  return amount - absorbed;
}

// Resolve one card played by `actor` against `target`. Returns a log line.
function resolve(card, actor, target) {
  switch (card.kind) {
    case 'attack': {
      const dealt = dealDamage(target, card.value);
      return `${actor.name} hits for ${card.value}${dealt < card.value ? ` (${card.value - dealt} blocked)` : ''}.`;
    }
    case 'burn': {
      const dealt = dealDamage(target, card.value);
      target.burn += card.id === 'pyre' ? 3 : 2;
      return `${actor.name} deals ${dealt} and sets ${target.name} burning (${target.burn}/turn).`;
    }
    case 'guard':
      actor.block += card.value;
      return `${actor.name} gains ${card.value} block.`;
    case 'mend': {
      const healed = Math.min(MAX_HP - actor.hp, card.value);
      actor.hp += healed;
      return `${actor.name} heals ${healed}.`;
    }
    case 'draw':
      drawCards(actor, 2);
      actor.ember += 1;
      return `${actor.name} stokes the fire: +2 cards, +1 ember.`;
    default:
      return '';
  }
}

function checkEnd() {
  if (foe.hp <= 0 || player.hp <= 0) {
    over = true;
    const won = foe.hp <= 0 && player.hp > 0;
    $('overlay-title').textContent = won ? 'THE FLAME IS YOURS' : 'THE FIRE GOES OUT';
    $('overlay-text').innerHTML = won
      ? `The Ash Knight crumbles to cinders with you at <b>${Math.max(player.hp, 0)} health</b>.<br>The duel took ${turn} turns.`
      : `Your ember fades at turn ${turn}. The Ash Knight keeps the flame — this time.`;
    $('overlay-btn').textContent = 'Duel again';
    $('overlay').classList.remove('hidden');
    banner(won ? 'Victory!' : 'Defeat.');
    return true;
  }
  return false;
}

function startTurn(who, foeOf) {
  who.block = 0;
  if (who.burn > 0) {
    who.hp -= who.burn;
    log(`${who.name} burns for ${who.burn}.`);
    if (checkEnd()) return false;
  }
  who.ember = TURN_EMBER;
  drawCards(who, Math.max(0, HAND_SIZE - who.hand.length));
  return true;
}

function render() {
  const setFighter = (prefix, who) => {
    $(`${prefix}-hp-fill`).style.width = `${Math.max(0, who.hp) / MAX_HP * 100}%`;
    $(`${prefix}-hp-text`).textContent = `${Math.max(0, who.hp)} / ${MAX_HP}`;
    $(`${prefix}-block`).textContent = `🛡 ${who.block} block`;
    const burn = $(`${prefix}-burn`);
    burn.textContent = `🔥 burn ${who.burn}`;
    burn.classList.toggle('hidden', who.burn === 0);
  };
  setFighter('foe', foe);
  setFighter('player', player);
  $('foe-deck').textContent = `deck ${foe.deck.length} · discard ${foe.discard.length}`;
  $('player-deck').textContent = `deck ${player.deck.length} · discard ${player.discard.length}`;
  $('foe-hand').innerHTML = foe.hand.map(() => '<div class="card-back">♞</div>').join('');
  $('energy').innerHTML = Array.from({ length: Math.max(TURN_EMBER, player.ember) },
    (_, i) => i < player.ember ? '◆' : '<span class="spent">◆</span>').join('');
  $('end-turn').disabled = busy || over;

  const hand = $('hand');
  hand.innerHTML = '';
  player.hand.forEach((card, index) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `card ${card.kind}` + (!busy && !over && card.cost <= player.ember ? ' playable' : '');
    el.disabled = busy || over || card.cost > player.ember;
    el.innerHTML = `<span class="cost">${card.cost}</span>
      <div class="suit">${card.suit}</div>
      <div class="cname">${card.name}</div>
      <div class="ctype">${card.kind}</div>
      <div class="ctext">${card.text}</div>
      <div class="cvalue">${card.kind === 'attack' || card.kind === 'burn' ? '⚔ ' + card.value
        : card.kind === 'guard' ? '🛡 ' + card.value
        : card.kind === 'mend' ? '✚ ' + card.value : '✦ draw 2'}</div>`;
    el.addEventListener('click', () => playPlayerCard(index));
    hand.appendChild(el);
  });
}

function playPlayerCard(index) {
  if (busy || over) return;
  const card = player.hand[index];
  if (!card || card.cost > player.ember) return;
  player.ember -= card.cost;
  player.hand.splice(index, 1);
  player.discard.push(card);
  showPlayed(card, 'You');
  log(resolve(card, player, foe));
  if (card.kind === 'attack' || card.kind === 'burn') {
    $('foe-bar').classList.remove('shake'); void $('foe-bar').offsetWidth; $('foe-bar').classList.add('shake');
  }
  render();
  checkEnd();
}

function aiTakeTurn() {
  if (over) return;
  banner('The Ash Knight moves…');
  const step = () => {
    if (checkEnd()) { render(); return; }
    // Simple priorities: finish the player, heal when low, guard when the
    // player threatens, otherwise play the biggest affordable attack.
    const affordable = foe.hand.filter((c) => c.cost <= foe.ember);
    if (affordable.length === 0) return finishAiTurn();
    const lethal = affordable.find((c) => (c.kind === 'attack' || c.kind === 'burn')
      && c.value - player.block >= player.hp);
    const heal = foe.hp <= 8 && affordable.find((c) => c.kind === 'mend');
    const guard = player.hp > 10 && foe.block === 0 && Math.random() < 0.45
      && affordable.find((c) => c.kind === 'guard');
    const attacks = affordable.filter((c) => c.kind === 'attack' || c.kind === 'burn')
      .sort((a, b) => b.value - a.value);
    const card = lethal || heal || guard || attacks[0]
      || affordable.find((c) => c.kind === 'draw') || affordable[0];
    foe.ember -= card.cost;
    foe.hand.splice(foe.hand.indexOf(card), 1);
    foe.discard.push(card);
    showPlayed(card, 'The Ash Knight');
    log(resolve(card, foe, player));
    if (card.kind === 'attack' || card.kind === 'burn') {
      $('player-bar').classList.remove('shake'); void $('player-bar').offsetWidth; $('player-bar').classList.add('shake');
    }
    render();
    if (!checkEnd()) setTimeout(step, 750);
  };
  setTimeout(step, 650);
}

function finishAiTurn() {
  if (over) return;
  turn++;
  busy = false;
  if (startTurn(player, foe)) banner(`Turn ${turn} — your move. Spend ember, strike true.`);
  render();
}

$('end-turn').addEventListener('click', () => {
  if (busy || over) return;
  busy = true;
  render();
  if (startTurn(foe, player)) aiTakeTurn();
  else render();
});

function newGame() {
  player = newDuelist('You');
  foe = newDuelist('The Ash Knight');
  turn = 1; busy = false; over = false;
  drawCards(player, HAND_SIZE);
  drawCards(foe, HAND_SIZE);
  player.ember = TURN_EMBER;
  $('played-card').classList.add('hidden');
  $('overlay').classList.add('hidden');
  banner('Turn 1 — your move. Spend ember, strike true.');
  log('The Ash Knight waits across the fire. Click a glowing card to play it.');
  render();
}

$('overlay-btn').addEventListener('click', newGame);

// Boot into a staged duel behind the title screen so the table reads at a glance.
player = newDuelist('You'); foe = newDuelist('The Ash Knight');
turn = 1; busy = false; over = false;
drawCards(player, HAND_SIZE); drawCards(foe, HAND_SIZE);
player.ember = TURN_EMBER;
render();

// Small handle for screenshot staging and automated smoke tests.
window.__ember = {
  start: newGame,
  state: () => ({ playerHp: player.hp, foeHp: foe.hp, turn, over, hand: player.hand.length }),
  stageMidgame() {
    newGame();
    player.hp = 14; player.block = 8; foe.hp = 11; foe.burn = 2; turn = 4;
    showPlayed(CARD_TYPES.kindle && { ...CARD_TYPES.kindle }, 'You');
    banner('Turn 4 — your move. The Knight is burning.');
    log('You deal 4 and set The Ash Knight burning (2/turn).');
    render();
  },
  stageVictory() {
    newGame();
    foe.hp = 0; player.hp = 9; turn = 6;
    render(); checkEnd();
  },
};
