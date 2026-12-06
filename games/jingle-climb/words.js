// Year 3 spelling lists (Term 1 practice sheets), grouped into word families.
// Entry format: "word|sentence|hint". Square brackets mark the part the sheet
// prints in bold. A leading * marks a word to offer more often: either it was
// misspelt on the practice sheet, or the sheet had not been practised yet.
export const WEEKS = [
  {
    id: 'w1', label: 'Week 1', pattern: 'Suffixes on longer words',
    families: [
      ['forget|Don’t forget to hang up your stocking!',
       '*forgett[ing]|Santa is always forgetting where he put his hat.|Double t before -ing',
       'forgott[en]|Have you forgotten your climbing shoes?|Double t before -en'],
      ['garden|There is a snowman in our garden.',
       'garden[er]|The gardener planted a Christmas tree.',
       'garden[ing]|Elves don’t do much gardening in the snow.'],
      ['commit|I commit to climbing every colour today.',
       '*committ[ed]|The elves committed to wrapping every present.|Double t before -ed'],
      ['*accident|I broke the bauble by accident.|Double c: ac-ci-dent',
       '*actual|Is that an actual reindeer?|act + ual'],
    ],
  },
  {
    id: 'w2', label: 'Week 2', pattern: 'Suffixes on longer words',
    families: [
      ['prefer|I prefer mince pies to Christmas pudding.',
       '*preferr[ing]|Preferring the warm, the cat slept by the fire.|Say pre-FER, so double the r',
       '*preferr[ed]|Rudolph preferred carrots to sprouts.|Say pre-FER, so double the r'],
      ['listen|Listen for sleigh bells on Christmas Eve.|Silent t',
       'listen[ing]|We were listening to carols on the radio.|Silent t',
       '*listen[ed]|The elves listened to music while they worked.|Silent t'],
      ['forbid|I forbid you to open presents early!',
       '*forbidd[en]|Peeking at presents is forbidden.|Double d before -en'],
      ['address|Write Santa’s address on the envelope.|Double d and double s',
       'answer|Do you know the answer to the cracker joke?|Silent w'],
    ],
  },
  {
    id: 'w7', label: 'Week 7', pattern: 'y inside words, ou, un-',
    families: [
      ['cr[y]stal|A snowflake is a tiny ice crystal.|y says i',
       'h[y]mn|We sang a hymn at the carol service.|y says i, silent n',
       's[y]rup|I like syrup on my pancakes.|y says i'],
      ['c[ou]ple|Can I have a couple of chocolates?|ou says u',
       'c[ou]rage|It takes courage to climb to the very top.|ou says u',
       't[ou]gh|That purple climb was really tough!|ough says uff'],
      ['[un]cover|Let’s uncover the secret present.',
       '*[un]known|The naughty elf’s name is unknown.|un + known (silent k)'],
      ['complete|The tree is complete when the star is on top.',
       '*decide|Decide which colour to climb next.|c says s'],
    ],
  },
  {
    id: 'w8', label: 'Week 8', pattern: 'y inside words, ou, un-',
    families: [
      ['p[y]ramid|We built a pyramid of presents.|y says i',
       'ox[y]gen|Mountain climbers need oxygen at the top.|y says i',
       't[y]pical|It is typical for reindeer to love carrots.|y says i'],
      ['tr[ou]ble|The naughty elf is in trouble again.|ou says u',
       'd[ou]ble|Santa ate a double helping of pudding.|ou says u',
       '*fl[ou]rish|She signed her card with a flourish.|flour + ish'],
      ['[un]even|The holds on this wall are uneven.',
       '[un]welcome|Snow in my boots is unwelcome.'],
      ['*describe|Describe your favourite present.|de-scribe',
       '*difficult|That overhang is difficult to climb.|Double f: dif-fi-cult'],
    ],
  },
  {
    id: 'w9', label: 'Week 9', pattern: 'dis-, mis-, in-',
    families: [
      ['agree|We all agree that Christmas is magic.',
       '[dis]agree|I disagree that sprouts are tasty.'],
      ['behave|Behave, or you’ll be on the naughty list!',
       '[mis]behave|Elves who misbehave get a lump of coal.'],
      ['active|Climbing keeps you active.',
       '[in]active|The sleepy reindeer was inactive all day.'],
      ['obedient|The obedient puppy sat by the tree.|o-be-di-ent',
       '[dis]obedient|The disobedient elf ate all the cookies.|dis + obedient'],
      ['[dis]appear|Watch the mince pies disappear!|dis + appear (double p)',
       'early|Santa came early this year.|ear says er'],
    ],
  },
  {
    id: 'w10', label: 'Week 10', pattern: 'dis-, mis-, in-',
    families: [
      ['appoint|Santa will appoint a new head elf.|Double p',
       '[dis]appoint|I don’t want to disappoint my coach.|dis + appoint (double p)'],
      ['spell|Can you spell reindeer?',
       '[mis]spell|Try not to misspell your name on the card.|mis + spell = double s'],
      ['correct|That answer is correct!|Double r',
       '[in]correct|That spelling is incorrect, have another go.|in + correct'],
      ['*respectful|Be respectful and quiet in the library.|respect + ful (one l)',
       '*[dis]respectful|It is disrespectful to push in the queue.|dis + respect + ful'],
      ['earth|Santa flies all around the earth in one night.|ear says er',
       'eight|Santa has eight reindeer, plus Rudolph.|eigh says ay'],
    ],
  },
  {
    id: 'w11', label: 'Week 11', pattern: 'dis-, mis-, in-',
    families: [
      ['obey|The reindeer obey Santa’s commands.',
       '[dis]obey|Never disobey the climbing wall rules.'],
      ['heard|I heard bells on the roof!|ear says er',
       '[mis]heard|I misheard and sang “jingle smells”.|mis + heard'],
      ['*visible|The star is visible from far away.|-ible ending',
       '*[in]visible|Santa is invisible when he lands.|in + visible'],
      ['judge|The judge picked the best snowman.|dge at the end',
       '[mis]judge|Don’t misjudge the jump to that hold.|mis + judge'],
      ['*enough|Have we got enough wrapping paper?|ough says uff',
       '*exercise|Climbing is great exercise.|ex-er-cise'],
    ],
  },
];

function parse(entry, week, fam) {
  const tricky = entry.startsWith('*');
  const [marked, sentence, hint = ''] = entry.replace(/^\*/, '').split('|');
  return { word: marked.replace(/[[\]]/g, ''), marked, sentence, hint, tricky, week, fam };
}

export const WORDS = [];
WEEKS.forEach((w) => w.families.forEach((f, i) => f.forEach((e) => WORDS.push(parse(e, w.id, `${w.id}.${i}`)))));
export const BY_WORD = Object.fromEntries(WORDS.map((w) => [w.word, w]));

// Bouldering circuit colours. Order here is only display order.
export const COLOURS = [
  { id: 'white', name: 'White', hex: '#f2f2f2', ink: '#222' },
  { id: 'yellow', name: 'Yellow', hex: '#ffd21f', ink: '#222' },
  { id: 'orange', name: 'Orange', hex: '#ff8a1f', ink: '#222' },
  { id: 'green', name: 'Green', hex: '#2ec94a', ink: '#fff' },
  { id: 'blue', name: 'Blue', hex: '#2271ff', ink: '#fff' },
  { id: 'purple', name: 'Purple', hex: '#9a3dff', ink: '#fff' },
  { id: 'pink', name: 'Pink', hex: '#ff5fb4', ink: '#fff' },
  { id: 'red', name: 'Red', hex: '#ff2d2d', ink: '#fff' },
  { id: 'black', name: 'Black', hex: '#2a2a2a', ink: '#fff' },
];
export const COLOUR = Object.fromEntries(COLOURS.map((c) => [c.id, c]));

export const CHALLENGES = [
  'Spell it while hanging from the start holds! 🙌',
  'Spell it in your best Santa voice! 🎅 Ho ho ho!',
  'Spell it standing on one leg like a flamingo 🦩',
  'Spell it with reindeer antlers on your head 🦌 (use your hands!)',
  'Whisper it like a sneaky elf 🤫',
  'Clap on every letter 👏',
  'Spell it, then do 3 star jumps ⭐',
  'Spell it like a robot snowman 🤖⛄',
];
