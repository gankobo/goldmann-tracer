export interface StimulusStyleItem {
  id: string;
  stimulusId: string;
  createdAt: number;
}

export function findStimulusStyleRepresentative<T extends StimulusStyleItem>(
  items: T[],
  stimulusId: string,
  excludeId?: string
): T | undefined {
  let representative: T | undefined;
  for (const item of items) {
    if (item.stimulusId !== stimulusId || item.id === excludeId) continue;
    if (!representative || item.createdAt < representative.createdAt) {
      representative = item;
    }
  }
  return representative;
}

export function isStimulusStyleRepresentative<T extends StimulusStyleItem>(
  items: T[],
  item: T
): boolean {
  return findStimulusStyleRepresentative(items, item.stimulusId)?.id === item.id;
}

export function uniqueStimulusStyleRepresentatives<T extends StimulusStyleItem>(
  items: T[]
): T[] {
  const representatives = new Map<string, T>();
  for (const item of items) {
    const current = representatives.get(item.stimulusId);
    if (!current || item.createdAt < current.createdAt) {
      representatives.set(item.stimulusId, item);
    }
  }
  return Array.from(representatives.values());
}
