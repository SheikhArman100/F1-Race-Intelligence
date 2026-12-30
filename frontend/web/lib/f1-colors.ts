export interface ConstructorLivery {
  id: string;
  name: string;
  hex: string;
}

export const CONSTRUCTOR_LIVERIES: Record<string, ConstructorLivery> = {
  ferrari: { id: 'ferrari', name: 'Ferrari', hex: '#E8002D' },
  mclaren: { id: 'mclaren', name: 'McLaren', hex: '#FF8000' },
  red_bull: { id: 'red_bull', name: 'Red Bull Racing', hex: '#3671C6' },
  mercedes: { id: 'mercedes', name: 'Mercedes', hex: '#27F4D2' },
  aston_martin: { id: 'aston_martin', name: 'Aston Martin', hex: '#229971' },
  alpine: { id: 'alpine', name: 'Alpine', hex: '#FF87BC' },
  williams: { id: 'williams', name: 'Williams', hex: '#64C4FF' },
  rb: { id: 'rb', name: 'RB', hex: '#6692FF' },
  haas: { id: 'haas', name: 'Haas', hex: '#B6BABD' },
  sauber: { id: 'sauber', name: 'Kick Sauber', hex: '#52E252' },
};

const DRIVER_TO_CONSTRUCTOR: Record<string, string> = {
  // Codes
  VER: 'red_bull',
  PER: 'red_bull',
  NOR: 'mclaren',
  PIA: 'mclaren',
  LEC: 'ferrari',
  SAI: 'ferrari',
  HAM: 'mercedes',
  RUS: 'mercedes',
  ALO: 'aston_martin',
  STR: 'aston_martin',
  GAS: 'alpine',
  OCO: 'alpine',
  ALB: 'williams',
  COL: 'williams',
  SAR: 'williams',
  TSU: 'rb',
  RIC: 'rb',
  LAW: 'rb',
  HUL: 'haas',
  MAG: 'haas',
  BOT: 'sauber',
  ZHO: 'sauber',
  // Car numbers
  '1': 'red_bull',
  '11': 'red_bull',
  '4': 'mclaren',
  '81': 'mclaren',
  '16': 'ferrari',
  '55': 'ferrari',
  '44': 'mercedes',
  '63': 'mercedes',
  '14': 'aston_martin',
  '18': 'aston_martin',
  '10': 'alpine',
  '31': 'alpine',
  '23': 'williams',
  '43': 'williams',
  '22': 'rb',
  '3': 'rb',
  '30': 'rb',
  '27': 'haas',
  '20': 'haas',
  '77': 'sauber',
  '24': 'sauber',
};

const DEFAULT_LIVERY: ConstructorLivery = {
  id: 'default',
  name: 'F1 Team',
  hex: '#94A3B8',
};

/**
 * Returns the official F1 constructor livery metadata by constructor ID or name.
 */
export function getConstructorLivery(constructorIdOrName?: string): ConstructorLivery {
  if (!constructorIdOrName) return DEFAULT_LIVERY;
  const key = constructorIdOrName.toLowerCase().trim().replace(/\s+/g, '_');
  if (CONSTRUCTOR_LIVERIES[key]) return CONSTRUCTOR_LIVERIES[key];

  for (const livery of Object.values(CONSTRUCTOR_LIVERIES)) {
    if (key.includes(livery.id) || livery.name.toLowerCase().includes(key)) {
      return livery;
    }
  }
  return DEFAULT_LIVERY;
}

/**
 * Returns the constructor livery for a driver by 3-letter code (e.g. "LEC") or car number (e.g. 16).
 */
export function getDriverLivery(codeOrNumber: string | number): ConstructorLivery {
  const key = String(codeOrNumber).toUpperCase().trim();
  const constructorId = DRIVER_TO_CONSTRUCTOR[key];
  return constructorId ? CONSTRUCTOR_LIVERIES[constructorId] ?? DEFAULT_LIVERY : DEFAULT_LIVERY;
}
