import type { HatchDirection } from './hatching';
import { parseStimulusDisplayLevel } from './stimulusLevel';

export interface HatchFamily {
  direction: HatchDirection;
  spacing: number;
  strokeWidth: number;
  opacity: number;
  dashArray?: string;
}

export interface ScotomaAppearance {
  fillOpacity: number;
  hatchFamilies: HatchFamily[];
}

export function getScotomaAppearance(stimulusId: string): ScotomaAppearance {
  const level = parseStimulusDisplayLevel(stimulusId);
  if (!level) {
    return {
      fillOpacity: 0.14,
      hatchFamilies: [{ direction: 'down', spacing: 5.5, strokeWidth: 0.45, opacity: 0.7 }],
    };
  }

  if (level.size === 'V' && level.number >= 4) {
    return { fillOpacity: 0.85, hatchFamilies: [] };
  }

  if (level.size === 'V') {
    return {
      fillOpacity: 0.38,
      hatchFamilies: [
        { direction: 'down', spacing: 2.8, strokeWidth: 0.5, opacity: 0.9 },
        { direction: 'up', spacing: 2.8, strokeWidth: 0.5, opacity: 0.9 },
      ],
    };
  }

  if (level.size === 'IV') {
    return {
      fillOpacity: 0.26,
      hatchFamilies: [
        { direction: 'down', spacing: 3.2, strokeWidth: 0.48, opacity: 0.85 },
        { direction: 'up', spacing: 6.4, strokeWidth: 0.42, opacity: 0.72 },
      ],
    };
  }

  if (level.size === 'III') {
    return {
      fillOpacity: 0.2,
      hatchFamilies: [
        { direction: 'down', spacing: 4.0, strokeWidth: 0.46, opacity: 0.76 },
        { direction: 'horizontal', spacing: 8.0, strokeWidth: 0.36, opacity: 0.58 },
      ],
    };
  }

  if (level.size === 'II') {
    return {
      fillOpacity: 0.17,
      hatchFamilies: [{ direction: 'up', spacing: 4.6, strokeWidth: 0.44, opacity: 0.72 }],
    };
  }

  const spacing = Math.max(3.8, 7.2 - level.number * 0.8 - (level.letterRank - 1) * 0.12);
  return {
    fillOpacity: 0.12 + level.number * 0.01,
    hatchFamilies: [{ direction: 'down', spacing, strokeWidth: 0.42, opacity: 0.68 }],
  };
}
