// The ten homonym rounds, in the order the game plays them. Each round is one word with two
// different jobs: the same answer fills both sentences, but means something else in each.
// Sentences use "___" for the blank; the renderer replaces it with letter boxes.
// Five spares (SPRING, LIGHT, DATE, STALK, LEAF) stayed out so the run is exactly ten rounds.

export const ROUNDS = [
  {
    word: 'BARK',
    sentences: ['The ___ barked at the mailman.', 'The ___ peeled off the old oak.'],
    meanings: ['the sound a dog makes', 'the covering of a tree'],
  },
  {
    word: 'PORT',
    sentences: ['The ship docked at the ___ at dawn.', 'He poured a glass of ___ after dinner.'],
    meanings: ['a harbor', 'a sweet red wine'],
  },
  {
    word: 'BAT',
    sentences: ['The ___ flew out of the cave at dusk.', 'He swung the ___ and hit a home run.'],
    meanings: ['a flying mammal', 'a club used in baseball'],
  },
  {
    word: 'BANK',
    sentences: ['She deposited her pay at the ___.', 'They picnicked on the river ___.'],
    meanings: ['a financial institution', 'the edge of a river'],
  },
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
    word: 'WAVE',
    sentences: ['She gave a friendly ___ from the porch.', 'The surfer rode the biggest ___ of the day.'],
    meanings: ['a hand gesture', 'an ocean swell'],
  },
  {
    word: 'RING',
    sentences: ['He slipped the gold ___ onto her finger.', 'The church bells ___ every Sunday.'],
    meanings: ['a piece of jewelry', 'to sound (verb)'],
  },
  {
    word: 'MATCH',
    sentences: ['Strike a ___ to light the candle.', 'The tennis ___ lasted three hours.'],
    meanings: ['a fire stick', 'a game or contest'],
  },
];

/** The worked example shown on the cover, kept here beside the rounds it comes from. */
export const WORKED_EXAMPLE = ROUNDS[0];
