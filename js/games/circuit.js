// Le circuit électrique (E11-T6, #73) — « Questionner le monde : l'électricité ».
//  Niveau 1 : nommer les pièces d'un circuit (pile, fil, ampoule, interrupteur) et leur rôle.
//  Niveau 2 : la lampe s'allume-t-elle ? (seulement si le courant peut faire le tour complet) ;
//             remettre dans l'ordre le chemin du courant.
//  Niveau 3 : réparer un circuit dont la lampe reste éteinte ; quel objet laisse passer le courant.
// Exactitude : la lampe ne s'allume que si la boucle est complète (fermée).

const NAMES = ['Léa', 'Inès', 'Camille', 'Maëlys', 'Zoé', 'Jade', 'Nina', 'Emma', 'Noé', 'Tom', 'Yanis', 'Ali', 'Lucas', 'Hugo', 'Kenzo', 'Sacha'];

const SKILL = {
  parts: 'pièces d\'un circuit',
  closed: 'circuit fermé ou ouvert',
  order: 'chemin du courant',
  repair: 'réparer un circuit',
  conductor: 'matériaux qui laissent passer le courant',
};

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const sortedKey = (list) => [...list].sort().join('+');
const who = (rng) => rng.pick(NAMES);
const textChoices = (items) => items.map((text) => ({ value: text, text }));

// --- Niveau 1 ---------------------------------------------------------------------------------------

const PARTS = {
  pile: {
    label: 'Pile',
    asks: ['fournit l\'électricité', 'donne le courant au circuit'],
    why: 'La pile fournit l\'électricité : sans elle, l\'ampoule ne peut pas s\'allumer.',
  },
  ampoule: {
    label: 'Ampoule',
    asks: ['s\'allume et éclaire', 'brille quand le courant passe'],
    why: 'L\'ampoule s\'allume et éclaire quand le courant la traverse.',
  },
  fil: {
    label: 'Fil',
    asks: ['transporte le courant', 'fait circuler le courant'],
    why: 'Le fil transporte le courant de la pile jusqu\'à l\'ampoule.',
  },
  interrupteur: {
    label: 'Interrupteur',
    asks: ['ouvre ou ferme le circuit', 'laisse ou arrête le courant'],
    why: 'L\'interrupteur ferme le circuit pour allumer, et l\'ouvre pour éteindre.',
  },
};

const CONTEXTS = [
  { text: 'Dans une lampe de poche', emoji: '🔦' },
  { text: 'Dans un jouet qui s\'allume' },
  { text: 'Dans un circuit fait en classe' },
  { text: 'Dans une petite lampe de table', emoji: '💡' },
  { text: 'Sur le bureau, dans un circuit de carton' },
];

function partQuestion(rng) {
  const ctx = rng.pick(CONTEXTS);
  const keys = Object.keys(PARTS);
  const right = rng.pick(keys);
  const ask = rng.pick(PARTS[right].asks);
  const wrong = rng.sample(keys.filter((k) => k !== right), 2);
  const prompt = `${ctx.text}, quelle pièce ${ask} ?`;
  return {
    key: `circuit:piece:${ctx.text}:${ask}:${sortedKey([right, ...wrong])}:${right}`,
    type: 'choice',
    prompt,
    speak: prompt,
    display: {
      ...(ctx.emoji ? { show: { emoji: ctx.emoji } } : {}),
      choices: rng.shuffle([right, ...wrong].map((k) => ({ value: k, text: PARTS[k].label }))),
    },
    answer: right,
    explain: PARTS[right].why,
    skill: SKILL.parts,
  };
}

// --- Niveau 2 ---------------------------------------------------------------------------------------

const CLOSED = [
  'la boucle est complète : un fil va de la pile à l\'ampoule, un autre ramène le courant à la pile, et l\'interrupteur est fermé',
  'le courant peut faire le tour complet, de la pile à l\'ampoule puis de nouveau à la pile, et l\'interrupteur est fermé',
  'le fil va de la pile à l\'ampoule, puis revient à la pile en faisant le tour complet',
  'la boucle est complète : les fils et l\'interrupteur sont tous branchés',
];

const OPEN = [
  'un fil est détaché de la pile',
  'l\'interrupteur est ouvert',
  'le fil ne touche pas l\'ampoule',
  'l\'ampoule n\'est reliée qu\'à un seul fil',
  'le fil qui revient à la pile est coupé',
];

const LIGHT_CHOICES = [
  { value: 'oui', text: 'Oui, elle s\'allume.' },
  { value: 'non', text: 'Non, elle reste éteinte.' },
];

function closedQuestion(rng) {
  const closed = rng.chance(0.5);
  const situation = rng.pick(closed ? CLOSED : OPEN);
  const name = who(rng);
  const prompt = `${name} a monté un circuit : ${situation}. L'ampoule s'allume-t-elle ?`;
  return {
    key: `circuit:etat:${closed ? 'ferme' : 'ouvert'}:${situation}:${name}`,
    type: 'choice',
    prompt,
    speak: prompt,
    display: { choices: rng.shuffle(LIGHT_CHOICES.map((c) => ({ ...c }))) },
    answer: closed ? 'oui' : 'non',
    explain: closed
      ? 'Le courant fait le tour complet : le circuit est fermé, donc l\'ampoule s\'allume.'
      : 'Le courant ne peut pas faire le tour complet : le circuit est ouvert, donc l\'ampoule reste éteinte.',
    skill: SKILL.closed,
  };
}

const CHEMINS = [
  [
    'Le courant sort de la pile.',
    'Il passe dans le fil qui part vers l\'ampoule.',
    'Il traverse l\'ampoule.',
    'Il revient à la pile par le fil qui revient.',
  ],
  [
    'Le courant sort de la pile.',
    'Il passe dans le fil qui part vers l\'interrupteur fermé.',
    'Il traverse l\'ampoule.',
    'Il revient à la pile par le fil qui revient.',
  ],
];

function orderQuestion(rng) {
  const steps = rng.pick(CHEMINS);
  let items = rng.shuffle([...steps]);
  while (items.every((s, i) => s === steps[i])) items = rng.shuffle([...steps]);
  return {
    key: `circuit:ordre:${steps[1]}`,
    type: 'order',
    prompt: 'Remets les étapes du courant dans l\'ordre.',
    speak: 'Remets les étapes du courant dans l\'ordre.',
    display: { items },
    answer: steps,
    explain: 'Le courant part de la pile, fait le tour du circuit et revient à la pile.',
    skill: SKILL.order,
  };
}

// --- Niveau 3 ---------------------------------------------------------------------------------------

const FIXES = [
  {
    cause: 'l\'interrupteur est ouvert',
    right: 'Fermer l\'interrupteur',
    why: 'L\'interrupteur ouvert coupe le circuit ; le fermer rétablit la boucle.',
  },
  {
    cause: 'un fil est détaché de la pile',
    right: 'Rebrancher le fil sur la pile',
    why: 'Un fil détaché coupe la boucle ; le rebrancher la referme.',
  },
  {
    cause: 'le fil ne touche pas l\'ampoule',
    right: 'Rebrancher le fil sur l\'ampoule',
    why: 'Si le fil ne touche pas l\'ampoule, le courant ne passe pas ; le rebrancher referme la boucle.',
  },
];

// Ces réparations ne rétablissent jamais la boucle : elles servent de mauvais choix.
const COUPURES = ['Ouvrir l\'interrupteur', 'Enlever la pile', 'Couper un fil'];

function repairQuestion(rng) {
  const fix = rng.pick(FIXES);
  const name = who(rng);
  // Un mauvais choix sur deux est une autre réparation, inopérante dans ce cas.
  const otherFixes = FIXES.filter((f) => f !== fix).map((f) => f.right);
  const wrong = [rng.pick(otherFixes), rng.pick(COUPURES)];
  return {
    key: `circuit:reparer:${fix.right}:${name}:${sortedKey(wrong)}`,
    type: 'choice',
    prompt: `${name} a monté un circuit, mais la lampe reste éteinte : ${fix.cause}. Que faut-il faire pour l'allumer ?`,
    speak: `${name} a monté un circuit, mais la lampe reste éteinte : ${fix.cause}. Que faut-il faire pour l'allumer ?`,
    display: { choices: rng.shuffle(textChoices([fix.right, ...wrong])) },
    answer: fix.right,
    explain: fix.why,
    skill: SKILL.repair,
  };
}

const METALS = ['une cuillère en métal', 'un trombone', 'une pièce de monnaie', 'une clé en fer'];
const INSULATORS = ['un bâton de bois', 'un morceau de plastique', 'une gomme', 'une feuille de papier'];
const CONDUCTOR_PROMPTS = [
  'Le fil laisse passer le courant. Lequel de ces objets le laisse aussi passer ?',
  'Quel objet peut remplacer le fil pour laisser passer le courant ?',
  'Quel objet laisse passer le courant, comme le fil ?',
];

function conductorQuestion(rng) {
  const right = rng.pick(METALS);
  const wrong = rng.sample(INSULATORS, 2);
  const prompt = rng.pick(CONDUCTOR_PROMPTS);
  return {
    key: `circuit:conducteur:${CONDUCTOR_PROMPTS.indexOf(prompt)}:${right}:${sortedKey(wrong)}`,
    type: 'choice',
    prompt,
    speak: prompt,
    display: { choices: rng.shuffle(textChoices([right, ...wrong])) },
    answer: right,
    explain: 'Le métal laisse passer le courant : c\'est un conducteur. Le bois, le plastique, la gomme et le papier bloquent le courant : ce sont des isolants.',
    skill: SKILL.conductor,
  };
}

// --- Déroulé ----------------------------------------------------------------------------------------

const FAMILIES = {
  1: [[1, partQuestion]],
  2: [[3, closedQuestion], [1, orderQuestion]],
  3: [[3, repairQuestion], [2, conductorQuestion]],
};

function pickFamily(level, rng) {
  const list = FAMILIES[level];
  const total = list.reduce((sum, [w]) => sum + w, 0);
  let roll = rng.next() * total;
  for (const [weight, make] of list) {
    roll -= weight;
    if (roll < 0) return make;
  }
  return list[list.length - 1][1];
}

export default {
  id: 'circuit',
  title: 'Le circuit électrique',
  island: 'monde',
  subject: 'monde',
  issue: 73,
  skills: [
    'Nommer les pièces d\'un circuit : pile, fil, ampoule, interrupteur',
    'Savoir que la lampe ne s\'allume que si le circuit est fermé',
    'Savoir ouvrir ou fermer un circuit pour éteindre ou allumer',
  ],
  levels: [
    { label: 'Niveau 1', hint: 'Les pièces du circuit' },
    { label: 'Niveau 2', hint: 'Circuit fermé ou ouvert ?' },
    { label: 'Niveau 3', hint: 'Réparer, conducteurs' },
  ],
  makeQuestion(level, rng, seen) {
    let q = pickFamily(level, rng)(rng);
    for (let i = 0; i < 12 && seen && seen.has(q.key); i++) q = pickFamily(level, rng)(rng);
    return q;
  },
};
