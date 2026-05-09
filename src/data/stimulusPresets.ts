import type { StimulusPreset } from '../store/types';

/**
 * Goldmann stimulus presets (the standard kinetic battery).
 *
 * Sizes I-V correspond to standard Goldmann spot diameters.
 * Luminance codes: number 1-4 = 1.0 log unit filter step, letter a-e = 0.1 log unit step.
 * "4e" is the brightest commonly used; "1a" the dimmest.
 *
 * Defaults are intentionally monochrome; users can recolor each stimulus level.
 *
 * Reorder, recolor, or extend this list as needed; existing isopters are not affected.
 */
export const STIMULUS_PRESETS: StimulusPreset[] = [
  {
    id: 'V/4e',
    label: 'V/4e',
    size: 'V',
    luminance: '4e',
    defaultColor: '#000000',
    defaultThickness: 1.4,
    defaultDashed: false,
    legendOrder: 0,
  },
  {
    id: 'IV/4e',
    label: 'IV/4e',
    size: 'IV',
    luminance: '4e',
    defaultColor: '#000000',
    defaultThickness: 1.2,
    defaultDashed: false,
    legendOrder: 1,
  },
  {
    id: 'III/4e',
    label: 'III/4e',
    size: 'III',
    luminance: '4e',
    defaultColor: '#000000',
    defaultThickness: 1.0,
    defaultDashed: true,
    legendOrder: 2,
  },
  {
    id: 'I/4e',
    label: 'I/4e',
    size: 'I',
    luminance: '4e',
    defaultColor: '#000000',
    defaultThickness: 0.9,
    defaultDashed: false,
    legendOrder: 3,
  },
  {
    id: 'I/4c',
    label: 'I/4c',
    size: 'I',
    luminance: '4c',
    defaultColor: '#000000',
    defaultThickness: 0.9,
    defaultDashed: true,
    legendOrder: 4,
  },
  {
    id: 'I/3e',
    label: 'I/3e',
    size: 'I',
    luminance: '3e',
    defaultColor: '#000000',
    defaultThickness: 0.6,
    defaultDashed: false,
    legendOrder: 5,
  },
  {
    id: 'I/3c',
    label: 'I/3c',
    size: 'I',
    luminance: '3c',
    defaultColor: '#000000',
    defaultThickness: 0.6,
    defaultDashed: true,
    legendOrder: 6,
  },
  {
    id: 'I/2e',
    label: 'I/2e',
    size: 'I',
    luminance: '2e',
    defaultColor: '#000000',
    defaultThickness: 0.4,
    defaultDashed: false,
    legendOrder: 7,
  },
  {
    id: 'I/2c',
    label: 'I/2c',
    size: 'I',
    luminance: '2c',
    defaultColor: '#000000',
    defaultThickness: 0.4,
    defaultDashed: true,
    legendOrder: 8,
  },
  {
    id: 'I/1e',
    label: 'I/1e',
    size: 'I',
    luminance: '1e',
    defaultColor: '#000000',
    defaultThickness: 0.2,
    defaultDashed: false,
    legendOrder: 9,
  },
  {
    id: 'I/1c',
    label: 'I/1c',
    size: 'I',
    luminance: '1c',
    defaultColor: '#000000',
    defaultThickness: 0.2,
    defaultDashed: true,
    legendOrder: 10,
  },
];

export function getPresetById(id: string): StimulusPreset | undefined {
  return STIMULUS_PRESETS.find((p) => p.id === id);
}
