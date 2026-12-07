/** Seule source des couleurs de l'interface. */

export type ColorMode = 'light' | 'dark';

const light = {
  graphite: '#1E2628',
  graphiteSoft: '#2A3436',
  ink: '#1E2628',
  muted: '#5B6669',
  faint: '#8A9496',
  petrol: '#1D5C5A',
  petrolDeep: '#164947',
  petrolTint: '#E6EFEE',
  canvas: '#EEF0EF',
  surface: '#FFFFFF',
  subtle: '#F4F5F5',
  hover: '#F6F8F7',
  line: '#D9DDDC',
  lineSoft: '#E6E9E8',
  ok: '#3A7A47',
  warn: '#A86A12',
  crit: '#A8321F',
  maint: '#56657A',
  neutral: '#6B7476',
  off: '#9AA2A4',
  petrolBright: '#4FA39F',
  onDark: '#C3CBCC',
  onDarkMuted: '#97A3A5',
  onDarkFaint: '#7F8B8D',
  maintOnDark: '#8C99A8',
} as const;

const dark = {
  graphite: '#121718',
  graphiteSoft: '#1A2123',
  ink: '#E6EBEB',
  muted: '#9AA3A5',
  faint: '#7A8486',
  petrol: '#3D8F8B',
  petrolDeep: '#2A6B68',
  petrolTint: '#1A3332',
  canvas: '#14191A',
  surface: '#1E2628',
  subtle: '#232B2D',
  hover: '#252D2F',
  line: '#2F383A',
  lineSoft: '#283032',
  ok: '#5BA86A',
  warn: '#D0923A',
  crit: '#D05A48',
  maint: '#7A8A9C',
  neutral: '#8A9496',
  off: '#6B7476',
  petrolBright: '#4FA39F',
  onDark: '#C3CBCC',
  onDarkMuted: '#97A3A5',
  onDarkFaint: '#7F8B8D',
  maintOnDark: '#8C99A8',
} as const;

export type TokenColors = typeof light;

let mode: ColorMode = 'light';

/** Appliqué avant le rendu des enfants quand le mode change. */
export function setColorMode(next: ColorMode) {
  mode = next;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = next;
  }
}

export function getColorMode(): ColorMode {
  return mode;
}

export const c: TokenColors = new Proxy({} as TokenColors, {
  get(_target, prop: string) {
    const palette = mode === 'dark' ? dark : light;
    return palette[prop as keyof TokenColors];
  },
});

export const font = {
  sans: '"Archivo Variable", "Archivo", system-ui, sans-serif',
};

/** Chiffres alignés en colonnes, sans police mono. */
export const num = { fontVariantNumeric: 'tabular-nums' } as const;
