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

test('au moins 30 questions distinctes par niveau', () => {
  for (const [level, qs] of Object.entries(byLevel)) {
    const distinct = new Set(qs.map((q) => q.key)).size;
    assert.ok(distinct >= 30, `niveau ${level} : ${distinct}`);
  }
});

test('niveau 1 : la pièce demandée est celle qui a le rôle décrit', () => {
  const roles = {
    'fournit l\'électricité': 'pile',
    'ouvre ou ferme le circuit': 'interrupteur',
    'laisse passer le courant d\'un bout à l\'autre': 'fil',
    'éclaire': 'ampoule',
  };
  for (const q of family(1, 'piece')) {
    const role = Object.entries(roles).find(([text]) => q.prompt.includes(text));
    assert.ok(role, q.prompt);
    assert.equal(q.answer, role[1], q.prompt);
  }
});

test('niveau 2 : fermé ↔ allume, ouvert ↔ reste éteint (la boucle complète est la seule condition)', () => {
  const qs = family(2, 'etat');
  assert.ok(qs.length > 50, `${qs.length} questions d'état`);
  for (const q of qs) {
    const closed = q.key.startsWith('circuit:etat:ferme:');
    const expected = closed ? 'oui' : 'non';
    assert.equal(q.answer, expected, q.key);
    assert.ok(closed ? !/détaché|ouvert|coupé|ne touche pas|seul/.test(q.prompt) : /détaché|ouvert|coupé|ne touche pas|seul/.test(q.prompt), q.prompt);
  }
  const answers = qs.map((q) => q.answer);
  const oui = answers.filter((a) => a === 'oui').length / answers.length;
  assert.ok(oui > 0.35 && oui < 0.65, `répartition oui : ${oui.toFixed(2)}`);
});

test('niveau 2 : l\'ordre du chemin du courant est celui de la pile à la pile', () => {
  for (const q of family(2, 'ordre')) {
    assert.equal(q.answer[0], 'Le courant sort de la pile.');
    assert.equal(q.answer[q.answer.length - 1], 'Il revient à la pile.');
    assert.deepEqual([...q.display.items].sort(), [...q.answer].sort(), q.key);
  }
});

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
    assert.ok(!q.display.choices.some((c) => c.value !== q.answer && c.text === fixes[cause]), q.key);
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
