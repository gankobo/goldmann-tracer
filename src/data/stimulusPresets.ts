import type { StimulusPreset } from '../store/types';

/**
 * Goldmann stimulus presets (the standard kinetic battery).
 *
 * Sizes I-V correspond to standard Goldmann spot diameters.
 * Luminance codes: number 1-4 = 1.0 log unit filter step, letter a-e = 0.1 log unit step.
 * "4e" is the brightest commonly used; "1a" the dimmest.
 *
 * Default colors follow a common (but not universal) clinical convention:
 *   V/4e   bright red    (largest peripheral)
 *   IV/4e  orange
 *   III/4e blue
 *   I/4e   green
 *   I/3e   teal
 *   I/2e   purple
 *   I/1e   gray (innermost)
 *
 * Reorder, recolor, or extend this list as needed; existing isopters are not affected.
 */
export const STIMULUS_PRESETS: StimulusPreset[] = [
  {
    id: 'V/4e',
    label: 'V/4e',
    size: 'V',
    luminance: '4e',
    defaultColor: '#d62728',
    defaultThickness: 0.6,
    legendOrder: 0,
  },
  {
    id: 'IV/4e',
    label: 'IV/4e',
    size: 'IV',
    luminance: '4e',
    defaultColor: '#ff7f0e',
    defaultThickness: 0.6,
    legendOrder: 1,
  },
  {
    id: 'III/4e',
    label: 'III/4e',
    size: 'III',
    luminance: '4e',
    defaultColor: '#1f77b4',
    defaultThickness: 0.6,
    legendOrder: 2,
  },
  {
    id: 'I/4e',
    label: 'I/4e',
    size: 'I',
    luminance: '4e',
    defaultColor: '#2ca02c',
    defaultThickness: 0.6,
    legendOrder: 3,
  },
  {
    id: 'I/3e',
    label: 'I/3e',
    size: 'I',
    luminance: '3e',
    defaultColor: '#17becf',
    defaultThickness: 0.6,
    legendOrder: 4,
  },
  {
    id: 'I/2e',
    label: 'I/2e',
    size: 'I',
    luminance: '2e',
    defaultColor: '#9467bd',
    defaultThickness: 0.6,
    legendOrder: 5,
  },
  {
    id: 'I/1e',
    label: 'I/1e',
    size: 'I',
    luminance: '1e',
    defaultColor: '#7f7f7f',
    defaultThickness: 0.6,
    legendOrder: 6,
  },
];

export function getPresetById(id: string): StimulusPreset | undefined {
  return STIMULUS_PRESETS.find((p) => p.id === id);
}
