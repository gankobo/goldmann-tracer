const SIZE_RANK: Record<string, number> = {
  I: 5,
  II: 4,
  III: 3,
  IV: 2,
  V: 1,
};

const LETTER_RANK: Record<string, number> = {
  a: 1,
  b: 2,
  c: 3,
  d: 4,
  e: 5,
};

const DISPLAY_SIZE_RANK: Record<string, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
};

interface StimulusLevel {
  sizeRank: number;
  numericRank: number;
  letterRank: number;
}

export interface StimulusDisplayLevel {
  size: string;
  number: number;
  letter: string;
  sizeRank: number;
  numericRank: number;
  letterRank: number;
}

export function isSameOrHigherStimulusLevel(candidateId: string, referenceId: string): boolean {
  const candidate = parseStimulusLevel(candidateId);
  const reference = parseStimulusLevel(referenceId);
  if (!candidate || !reference) return candidateId === referenceId;

  return compareStimulusLevel(candidate, reference) >= 0;
}

export function compareStimulusDisplayLevelDesc(aId: string, bId: string): number {
  const a = parseStimulusDisplayLevel(aId);
  const b = parseStimulusDisplayLevel(bId);
  if (!a || !b) return aId.localeCompare(bId);

  return compareStimulusLevel(b, a);
}

export function parseStimulusDisplayLevel(stimulusId: string): StimulusDisplayLevel | null {
  const parsed = parseStimulusParts(stimulusId);
  if (!parsed) return null;

  return {
    ...parsed,
    sizeRank: DISPLAY_SIZE_RANK[parsed.size],
    numericRank: parsed.number,
    letterRank: LETTER_RANK[parsed.letter],
  };
}

function parseStimulusLevel(stimulusId: string): StimulusLevel | null {
  const parsed = parseStimulusParts(stimulusId);
  if (!parsed) return null;

  return {
    sizeRank: SIZE_RANK[parsed.size],
    numericRank: -parsed.number,
    letterRank: LETTER_RANK[parsed.letter],
  };
}

function parseStimulusParts(stimulusId: string): { size: string; number: number; letter: string } | null {
  const match = stimulusId.trim().match(/^(I{1,3}|IV|V)\/(\d+)([a-e])$/i);
  if (!match) return null;

  const size = match[1].toUpperCase();
  const number = Number(match[2]);
  const letter = match[3].toLowerCase();
  if (
    !Number.isFinite(number) ||
    SIZE_RANK[size] === undefined ||
    DISPLAY_SIZE_RANK[size] === undefined ||
    LETTER_RANK[letter] === undefined
  ) {
    return null;
  }

  return { size, number, letter };
}

function compareStimulusLevel(a: StimulusLevel, b: StimulusLevel): number {
  const sizeDiff = a.sizeRank - b.sizeRank;
  if (sizeDiff !== 0) return sizeDiff;

  const numericDiff = a.numericRank - b.numericRank;
  if (numericDiff !== 0) return numericDiff;

  return a.letterRank - b.letterRank;
}
