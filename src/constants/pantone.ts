export interface SwatchPreset {
  readonly id: string;
  readonly name: string;
  readonly hex: string;
  readonly pantone: string;
}

export interface PantoneEntry {
  readonly code: string;
  readonly name: string;
  readonly hex: string;
}

/** 9 preset base swatches matching the inspected MVP Visuals studio */
export const BASE_COLOR_SWATCHES: readonly SwatchPreset[] = [
  { id: 'mvp_gold', name: 'MVP Gold', hex: '#f1b241', pantone: 'Pantone 143 C' },
  { id: 'white', name: 'White', hex: '#ffffff', pantone: 'Pantone White' },
  { id: 'royal_blue', name: 'Royal Blue', hex: '#1d4ed8', pantone: 'Pantone 286 C' },
  { id: 'forest_green', name: 'Forest Green', hex: '#166534', pantone: 'Pantone 349 C' },
  { id: 'red_shift', name: 'Red Shift', hex: '#dc2626', pantone: 'Pantone 185 C' },
  { id: 'pitch_black', name: 'Pitch Black', hex: '#18181b', pantone: 'Pantone Black 6 C' },
  { id: 'vibrant_orange', name: 'Vibrant Orange', hex: '#ea580c', pantone: 'Pantone 165 C' },
  { id: 'bright_yellow', name: 'Bright Yellow', hex: '#facc15', pantone: 'Pantone 108 C' },
  { id: 'hot_pink', name: 'Hot Pink', hex: '#ec4899', pantone: 'Pantone 213 C' },
] as const;

/** Curated Pantone Solid Coated library for exact code lookup & nearest-color matching */
export const PANTONE_LIBRARY: readonly PantoneEntry[] = [
  { code: 'White', name: 'Pantone White', hex: '#ffffff' },
  { code: 'Cool Gray 1 C', name: 'Pantone Cool Gray 1 C', hex: '#d9d9d6' },
  { code: 'Cool Gray 6 C', name: 'Pantone Cool Gray 6 C', hex: '#a7a8aa' },
  { code: 'Cool Gray 9 C', name: 'Pantone Cool Gray 9 C', hex: '#75787b' },
  { code: 'Cool Gray 11 C', name: 'Pantone Cool Gray 11 C', hex: '#53565a' },
  { code: 'Black 6 C', name: 'Pantone Black 6 C', hex: '#18181b' },
  { code: 'Black C', name: 'Pantone Black C', hex: '#2d2926' },
  { code: '108 C', name: 'Pantone 108 C', hex: '#fedb00' },
  { code: '116 C', name: 'Pantone 116 C', hex: '#ffcd00' },
  { code: '123 C', name: 'Pantone 123 C', hex: '#ffc72c' },
  { code: '130 C', name: 'Pantone 130 C', hex: '#f2a900' },
  { code: '137 C', name: 'Pantone 137 C', hex: '#ffa300' },
  { code: '143 C', name: 'Pantone 143 C', hex: '#f1b241' },
  { code: '151 C', name: 'Pantone 151 C', hex: '#ff8200' },
  { code: '165 C', name: 'Pantone 165 C', hex: '#ff671f' },
  { code: '172 C', name: 'Pantone 172 C', hex: '#fa4616' },
  { code: '179 C', name: 'Pantone 179 C', hex: '#e03c31' },
  { code: '185 C', name: 'Pantone 185 C', hex: '#e4002b' },
  { code: '186 C', name: 'Pantone 186 C', hex: '#c8102e' },
  { code: '187 C', name: 'Pantone 187 C', hex: '#a6192e' },
  { code: '200 C', name: 'Pantone 200 C', hex: '#ba0c2f' },
  { code: '202 C', name: 'Pantone 202 C', hex: '#862633' },
  { code: '213 C', name: 'Pantone 213 C', hex: '#e31c79' },
  { code: '219 C', name: 'Pantone 219 C', hex: '#da1884' },
  { code: '259 C', name: 'Pantone 259 C', hex: '#6d2077' },
  { code: '266 C', name: 'Pantone 266 C', hex: '#753bbd' },
  { code: '268 C', name: 'Pantone 268 C', hex: '#582c83' },
  { code: '2728 C', name: 'Pantone 2728 C', hex: '#0047bb' },
  { code: '281 C', name: 'Pantone 281 C', hex: '#00205b' },
  { code: '282 C', name: 'Pantone 282 C', hex: '#041e42' },
  { code: '286 C', name: 'Pantone 286 C', hex: '#0033a0' },
  { code: '293 C', name: 'Pantone 293 C', hex: '#003da5' },
  { code: '299 C', name: 'Pantone 299 C', hex: '#00a3e0' },
  { code: '300 C', name: 'Pantone 300 C', hex: '#005eb8' },
  { code: '306 C', name: 'Pantone 306 C', hex: '#00b5e2' },
  { code: '320 C', name: 'Pantone 320 C', hex: '#009ca6' },
  { code: '327 C', name: 'Pantone 327 C', hex: '#008675' },
  { code: '340 C', name: 'Pantone 340 C', hex: '#00965e' },
  { code: '347 C', name: 'Pantone 347 C', hex: '#009a44' },
  { code: '348 C', name: 'Pantone 348 C', hex: '#00843d' },
  { code: '349 C', name: 'Pantone 349 C', hex: '#046a38' },
  { code: '355 C', name: 'Pantone 355 C', hex: '#009639' },
  { code: '361 C', name: 'Pantone 361 C', hex: '#43b02a' },
  { code: '375 C', name: 'Pantone 375 C', hex: '#97d700' },
  { code: '469 C', name: 'Pantone 469 C', hex: '#693f23' },
  { code: '485 C', name: 'Pantone 485 C', hex: '#da291c' },
  { code: '7462 C', name: 'Pantone 7462 C', hex: '#00558c' },
  { code: '7546 C', name: 'Pantone 7546 C', hex: '#253746' },
  { code: '871 C', name: 'Pantone 871 C', hex: '#84754e' },
] as const;
