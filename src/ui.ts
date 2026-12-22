/**
 * Interface commune du téléphone et du PC (maquette v2 validée le 22/12/2026,
 * crampon.blandy-studio.com/maquette/interface-v2.html) : couleurs du logo
 * piste D, textes en anglais aussi courts que possible, format des mesures.
 * Chaque appli garde ses propres écrans mais ne prend ses valeurs qu'ici.
 */
import type {Device} from './clock';
import type {ToolName} from './router';

/** Couleurs tirées du logo piste D. L'orange est réservé aux actions. */
export const COLORS = {
  night: '#16263d',
  nightDark: '#0b1422',
  ink: '#0f1a2c',
  ice: '#dbe9f6',
  ice2: '#c9dbec',
  steel: '#9fb8cf',
  orange: '#ff6a2b',
  orangeDark: '#d9531a',
} as const;

export type Theme = {
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  /** Barre latérale (PC) et tiroir (téléphone). */
  frame: string;
  frameText: string;
  userBubble: string;
  userBubbleText: string;
  chip: string;
  chipText: string;
  action: string;
  actionText: string;
  link: string;
};

export const THEMES: {light: Theme; dark: Theme} = {
  light: {
    background: '#f5f8fb',
    surface: '#ffffff',
    text: COLORS.ink,
    textSecondary: '#52657d',
    border: '#dde5ee',
    frame: COLORS.night,
    frameText: '#e8f0f8',
    userBubble: COLORS.night,
    userBubbleText: '#ffffff',
    chip: COLORS.ice,
    chipText: COLORS.night,
    action: COLORS.orange,
    actionText: '#ffffff',
    link: COLORS.orangeDark,
  },
  dark: {
    background: COLORS.nightDark,
    surface: COLORS.night,
    text: '#e8f0f8',
    textSecondary: COLORS.steel,
    border: '#253a57',
    frame: COLORS.night,
    frameText: '#e8f0f8',
    userBubble: '#2d4a70',
    userBubbleText: '#ffffff',
    chip: '#253a57',
    chipText: COLORS.ice,
    action: COLORS.orange,
    actionText: '#ffffff',
    link: '#ff9a6b',
  },
};

export const RADIUS = {card: 14, control: 9, pill: 999} as const;

/** Tous les textes de l'interface, en anglais (décision du 22/12/2026). */
export const UI_TEXT = {
  appName: 'Crampon',
  tagline: {
    phone: 'Private AI, on this phone.',
    computer: 'Private AI, on this computer.',
  },
  bestFor: {phone: 'Best for this phone', computer: 'Best for this computer'},
  download: 'Download',
  downloading: 'Downloading',
  otherModels: 'Other models',
  cancel: 'Cancel',
  newChat: 'New chat',
  chats: 'Chats',
  model: 'Model',
  settings: 'Settings',
  about: 'About',
  change: 'Change',
  tools: 'Tools',
  theme: 'Theme',
  themeAuto: 'Auto',
  advanced: 'Advanced',
  message: 'Message',
  integratedGpu: 'integrated GPU',
  trialSlow: 'Slow on this device. Try a lighter model?',
  trialSwitch: 'Switch',
  trialKeep: 'Keep',
  /** Accueil sans choix (22/12/2026) : tout se fait seul. */
  gettingReady: 'Getting ready',
  waitingWifi: 'Waiting for Wi-Fi',
  /** About : ce que Crampon a choisi. */
  aboutModel: 'Model',
  aboutSpeed: 'Speed',
  aboutMemory: 'Memory',
  /** Écran About : ce que la version d'essai envoie. */
  reportsNotice:
    'Test version: usage data (speed, model, errors) and your questions and answers are sent to the developer to improve Crampon.',
  updatesNotice: 'New versions: crampon.blandy-studio.com',
} as const;

export const TOOL_LABELS: Record<ToolName, string> = {
  wikipedia: 'Wikipedia',
  calculate: 'Calculator',
  datetime: 'Time',
  read_url: 'Web page',
};

export const bestFor = (device: Device): string => UI_TEXT.bestFor[device];
export const tagline = (device: Device): string => UI_TEXT.tagline[device];

/** « 2.7 GB », « 640 MB ». */
export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  const gb = bytes / 1e9;
  return gb >= 1
    ? `${gb.toFixed(1)} GB`
    : `${Math.max(1, Math.round(bytes / 1e6))} MB`;
}

/** « 48 s », « 1 min 12 s », « 3 min ». */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  const rest = s % 60;
  return rest ? `${min} min ${rest} s` : `${min} min`;
}

/**
 * Ligne sous chaque réponse : durée totale (lecture de la question et des
 * notes, puis écriture) et vitesse d'écriture. « 48 s · 5 tok/s ».
 */
export function formatReplyMeta(
  totalMs?: number,
  tokensPerSecond?: number,
): string {
  const parts: string[] = [];
  if (totalMs !== undefined && Number.isFinite(totalMs) && totalMs >= 0) {
    parts.push(formatDuration(totalMs));
  }
  if (
    tokensPerSecond !== undefined &&
    Number.isFinite(tokensPerSecond) &&
    tokensPerSecond > 0
  ) {
    parts.push(
      `${tokensPerSecond < 10 ? tokensPerSecond.toFixed(1).replace(/\.0$/, '') : Math.round(tokensPerSecond)} tok/s`,
    );
  }
  return parts.join(' · ');
}

/** Pastille d'un outil : « Calculator · 80 × 15% = 12 », « Wikipedia · Pompe ». */
export function toolChip(tool: ToolName, detail?: string): string {
  const label = TOOL_LABELS[tool];
  const d = detail?.replace(/\s+/g, ' ').trim();
  return d ? `${label} · ${d.length > 48 ? `${d.slice(0, 47)}…` : d}` : label;
}

/**
 * Pastille d'un outil appelé par le modèle, d'après ses arguments et sa
 * réponse : « Calculator · 80 * 15% = 12 », « Time · Tokyo », « Wikipedia · pompe ».
 */
export function toolCallChip(
  tool: ToolName,
  input?: Record<string, unknown>,
  output?: string,
): string {
  const arg = (k: string) =>
    typeof input?.[k] === 'string' ? (input[k] as string) : '';
  switch (tool) {
    case 'calculate':
      return toolChip(
        tool,
        output && / = /.test(output) ? output : arg('expression'),
      );
    case 'datetime':
      return toolChip(
        tool,
        arg('timezone').split('/').pop()?.replace(/_/g, ' '),
      );
    case 'wikipedia':
      return toolChip(tool, arg('query'));
    default:
      return toolChip(tool, arg('url'));
  }
}
