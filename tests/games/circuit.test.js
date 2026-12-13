import { test } from 'node:test';
import assert from 'node:assert/strict';
import game from '../../js/games/circuit.js';
import { checkGameShape, checkGenerator, checkEpicene, textsOfQuestion } from '../helpers/game-checks.js';

const byLevel = checkGenerator(game, { draws: 500, minDistinct: 30 });
const all = () => Object.entries(byLevel).flatMap(([level, qs]) => qs.map((q) => [Number(level), q]));
const family = (level, prefix) => byLevel[level].filter((q) => q.key.startsWith(`circuit:${prefix}:`));

test('contrat du jeu', () => {
  checkGameShape(game);
  assert.equal(game.id, 'circuit');
  assert.equal(game.island, 'monde');
  assert.equal(game.subject, 'monde');
  assert.equal(game.issue, 73);
  assert.ok(game.skills.length >= 3);
});

test('au moins 30 questions distinctes par niveau, et 30 consignes distinctes', () => {
  for (const [level, qs] of Object.entries(byLevel)) {
    assert.ok(new Set(qs.map((q) => q.key)).size >= 30, `niveau ${level} : clés`);
    assert.ok(new Set(qs.map((q) => q.prompt)).size >= 30, `niveau ${level} : consignes`);
  }
});

// --- Niveau 1 : une consigne ne désigne qu'une seule pièce -----------------------------------------

test('niveau 1 : chaque consigne ne désigne qu\'une seule pièce, celle qui a ce rôle', () => {
  const ROLES = {
    pile: /fournit|donne le courant/,
    ampoule: /éclaire|brille/,
    fil: /transporte|fait circuler/,
    interrupteur: /ouvre ou ferme|laisse ou arrête/,
  };
  for (const q of family(1, 'piece')) {
    const hits = Object.entries(ROLES).filter(([, re]) => re.test(q.prompt)).map(([piece]) => piece);
    assert.deepEqual(hits, [q.answer], q.prompt);
  }
});

// --- Niveau 2 : fermé = boucle complète, fils nommés -------------------------------------------

test('niveau 2 : un circuit fermé est décrit comme une boucle ou un tour complet', () => {
  for (const q of family(2, 'etat').filter((x) => x.key.startsWith('circuit:etat:ferme:'))) {
    assert.match(q.prompt, /tour complet|boucle est complète/, q.prompt);
  }
});

test('niveau 2 : fermé ↔ allume, ouvert ↔ reste éteint', () => {
  const qs = family(2, 'etat');
  assert.ok(qs.length > 50, `${qs.length} questions d'état`);
  for (const q of qs) {
    const closed = q.key.startsWith('circuit:etat:ferme:');
    assert.equal(q.answer, closed ? 'oui' : 'non', q.key);
    const cut = /détaché|ouvert|coupé|ne touche pas|seul/.test(q.prompt);
    assert.equal(cut, !closed, q.prompt);
  }
  const oui = qs.filter((q) => q.answer === 'oui').length / qs.length;
  assert.ok(oui > 0.35 && oui < 0.65, `répartition oui : ${oui.toFixed(2)}`);
});

test('niveau 2 : l\'ordre du chemin du courant part de la pile, revient à la pile, et chaque fil précise sa place', () => {
  const qs = family(2, 'ordre');
  assert.ok(qs.length >= 20, `${qs.length} questions d'ordre`);
  for (const q of qs) {
    assert.equal(q.answer[0], 'Le courant sort de la pile.');
    assert.equal(q.answer[q.answer.length - 1], 'Il revient à la pile par le fil qui revient.');
    assert.deepEqual([...q.display.items].sort(), [...q.answer].sort(), q.key);
    for (const s of q.answer.filter((x) => /fil|interrupteur/.test(x))) assert.match(s, /qui (part|revient)/, s);
  }
});

// --- Niveau 3 : réparations -----------------------------------------------------------------------

test('niveau 3 : la réparation correspond à la cause écrite dans la question', () => {
  const fixes = {
    'l\'interrupteur est ouvert': 'Fermer l\'interrupteur',
    'un fil est détaché de la pile': 'Rebrancher le fil sur la pile',
    'le fil ne touche pas l\'ampoule': 'Rebrancher le fil sur l\'ampoule',
  };
  const qs = family(3, 'reparer');
  assert.ok(qs.length >= 30, `${qs.length} réparations`);
  for (const q of qs) {
    const cause = Object.keys(fixes).find((c) => q.prompt.includes(c));
    assert.ok(cause, q.prompt);
    assert.equal(q.answer, fixes[cause], q.prompt);
  }
});

test('niveau 3 : au moins deux choix ne sont pas des coupures, et la voix lit la même consigne', () => {
  for (const q of family(3, 'reparer')) {
    const pasCoupure = q.display.choices.filter((c) => !/^(Ouvrir|Enlever|Couper)/.test(c.text));
    assert.ok(pasCoupure.length >= 2, q.key);
  }
});

test('niveau 3 : le conducteur est un métal, les faux choix sont des isolants', () => {
  const metals = ['une cuillère en métal', 'un trombone', 'une pièce de monnaie', 'une clé en fer'];
  for (const q of family(3, 'conducteur')) {
    assert.ok(metals.includes(q.answer), q.key);
    assert.equal(q.display.choices.length, 3);
    for (const c of q.display.choices) if (c.value !== q.answer) assert.ok(!metals.includes(c.value), q.key);
  }
});

test('la voix lit la même consigne que l\'écran', () => {
  for (const [, q] of all()) {
    if (q.type === 'choice') assert.equal(q.speak, q.prompt, q.key);
  }
});

// --- Mixité, explications --------------------------------------------------------------------------

test('mixité : textes épicènes, prénoms de filles et de garçons', () => {
  for (const level of [1, 2, 3]) {
    checkEpicene(byLevel[level].flatMap(textsOfQuestion), { label: `« Le circuit électrique » niveau ${level}`, firstPerson: false });
  }
  for (const [, q] of all()) assert.ok(!/\b(il|elle) est (prêt|prête|content|contente|fatigué|fatiguée)\b/.test(q.prompt), q.prompt);
});

test('explications : utiles, jamais négatives', () => {
  for (const [, q] of all()) {
    assert.ok(q.explain.length > 25, q.key);
    assert.ok(!/faux|raté|perdu|nul|bête|erreur|mauvais/i.test(q.explain), q.key);
    assert.ok(q.skill, q.key);
  }
});
