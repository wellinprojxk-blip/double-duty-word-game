// The homonym pool: thirty words in three tiers of ten. Each word has two different jobs —
// the same answer fills both sentences, but means something else in each. Sentences use "___"
// for the blank; the renderer replaces it with the shared letter boxes.
//
// A run draws 3 from Tier 1, 4 from Tier 2 and 3 from Tier 3, shuffled within each tier:
// the first round is always concrete, the run gets harder, and no two runs play the same way.

export const TIERS = [
  // Tier 1 — concrete, high-frequency.
  [
    {
      word: 'BARK',
      sentences: ['The ___ barked at the mailman.', 'The ___ peeled off the old oak.'],
      meanings: ['the sound a dog makes', 'the covering of a tree'],
    },
    {
      word: 'BAT',
      sentences: ['The ___ flew out of the cave at dusk.', 'He swung the ___ and hit a home run.'],
      meanings: ['a flying mammal', 'a club used in baseball'],
    },
    {
      word: 'RING',
      sentences: ['He slipped the gold ___ onto her finger.', 'The church bells ___ every Sunday.'],
      meanings: ['a piece of jewelry', 'to sound (verb)'],
    },
    {
      word: 'SPRING',
      sentences: ['The ___ rains began in late March.', 'The old mattress lost a ___.'],
      meanings: ['the season after winter', 'a coiled metal fastener'],
    },
    {
      word: 'LIGHT',
      sentences: ['She turned off the kitchen ___.', 'The feather was ___ as air.'],
      meanings: ['a source of illumination', 'not heavy'],
    },
    {
      word: 'DATE',
      sentences: ['We set a ___ for the wedding.', 'She ate a ___ from the palm tree.'],
      meanings: ['a scheduled day', 'a sweet fruit'],
    },
    {
      word: 'STALK',
      sentences: ['A single ___ of wheat stood in the field.', 'He would ___ the deer through the woods.'],
      meanings: ['a plant stem', 'to follow secretly'],
    },
    {
      word: 'LEAF',
      sentences: ['A single ___ fell from the maple.', 'Please ___ through the magazine.'],
      meanings: ['a flat green part of a plant', 'to turn pages'],
    },
    {
      word: 'SEAL',
      sentences: ['The ___ balanced a ball on its nose.', 'Press the wax to ___ the envelope.'],
      meanings: ['a sea mammal', 'to close an envelope'],
    },
    {
      word: 'BOWL',
      sentences: ['She filled the ___ with hot soup.', 'He rolled the ball to ___ a strike.'],
      meanings: ['a deep dish', 'to roll a ball'],
    },
  ],

  // Tier 2 — polysemy and context shift.
  [
    {
      word: 'PORT',
      sentences: ['The ship docked at the ___ at dawn.', 'He poured a glass of ___ after dinner.'],
      meanings: ['a harbor', 'a sweet red wine'],
    },
    {
      word: 'BANK',
      sentences: ['She deposited her pay at the ___.', 'They picnicked on the river ___.'],
      meanings: ['a financial institution', 'the edge of a river'],
    },
    {
      word: 'WAVE',
      sentences: ['She gave a friendly ___ from the porch.', 'The surfer rode the biggest ___ of the day.'],
      meanings: ['a hand gesture', 'an ocean swell'],
    },
    {
      word: 'MATCH',
      sentences: ['Strike a ___ to light the candle.', 'The tennis ___ lasted three hours.'],
      meanings: ['a fire stick', 'a game or contest'],
    },
    {
      word: 'ROCK',
      sentences: ['The ___ sat at the edge of the trail.', 'The band will ___ the crowd all night.'],
      meanings: ['a stone', 'to play music'],
    },
    {
      word: 'TRAIN',
      sentences: ['The ___ pulled into the station at noon.', 'She will ___ the new recruits.'],
      meanings: ['a locomotive and cars', 'to coach'],
    },
    {
      word: 'PARK',
      sentences: ['We had a picnic in the ___.', 'He tried to ___ the car outside.'],
      meanings: ['a public garden', 'to stop a vehicle'],
    },
    {
      word: 'CLUB',
      sentences: ['He joined the chess ___ at school.', 'She swung a heavy ___ at the piñata.'],
      meanings: ['an association', 'a heavy stick'],
    },
    {
      word: 'LETTER',
      sentences: ['The first ___ of the word is silent.', 'She wrote a long ___ to her aunt.'],
      meanings: ['an alphabet character', 'a written message'],
    },
    {
      word: 'CRANE',
      sentences: ['A tall ___ waded in the marsh.', 'The ___ lifted the steel beam.'],
      meanings: ['a long-legged bird', 'a lifting machine'],
    },
  ],

  // Tier 3 — abstract, verb–noun flips.
  [
    {
      word: 'FAIR',
      sentences: ['The ___ opens every summer with rides and games.', 'It was a ___ decision, everyone agreed.'],
      meanings: ['a carnival', 'just and equitable'],
    },
    {
      word: 'MINT',
      sentences: ['The ___ grows wild by the garden wall.', 'The coin was fresh from the ___.'],
      meanings: ['a fragrant herb', 'the place that makes coins'],
    },
    {
      word: 'TIRE',
      sentences: ["The car's front ___ went flat.", 'Long hikes always ___ me out.'],
      meanings: ['a rubber wheel', 'to exhaust (verb)'],
    },
    {
      word: 'WELL',
      sentences: ['She felt ___ again after a long sleep.', 'They drew water from the old ___.'],
      meanings: ['healthy', 'a water well'],
    },
    {
      word: 'RIGHT',
      sentences: ['The ___ answer was on the board.', 'Turn ___ at the next corner.'],
      meanings: ['correct', 'a direction'],
    },
    {
      word: 'FINE',
      sentences: ['The soup tasted ___ after all.', 'The driver paid a ___ for speeding.'],
      meanings: ['good', 'a penalty fee'],
    },
    {
      word: 'SOUND',
      sentences: ['The ___ of rain filled the room.', 'The old bridge is still ___.'],
      meanings: ['noise', 'healthy'],
    },
    {
      word: 'CAPITAL',
      sentences: ['Paris is the ___ of France.', 'The company raised more ___ last year.'],
      meanings: ['a city', 'wealth'],
    },
    {
      word: 'NOVEL',
      sentences: ['She finished the ___ in one night.', 'They tried a ___ approach to the problem.'],
      meanings: ['a book', 'new'],
    },
    {
      word: 'GRAVE',
      sentences: ['The doctor had a ___ concern.', 'They laid flowers on the ___.'],
      meanings: ['serious', 'a burial place'],
    },
  ],
];

/** Every round in the pool, tier by tier. */
export const POOL = TIERS.flat();

/** How many rounds a run takes from each tier. */
export const DRAW = [3, 4, 3];

/** The worked example shown on the cover, kept beside the rounds it comes from. */
export const WORKED_EXAMPLE = TIERS[0][0];

function shuffle(items, random) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Draw one ten-round run: 3 + 4 + 3, shuffled within each tier. */
export function drawRun(random = Math.random) {
  return TIERS.flatMap((tier, index) => shuffle(tier, random).slice(0, DRAW[index]));
}

/** A stable run for screenshots and tests: the first rounds of each tier, in pool order. */
export function fixedRun() {
  return TIERS.flatMap((tier, index) => tier.slice(0, DRAW[index]));
}
