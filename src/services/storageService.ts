import { configurationStateSchema } from '@/schemas/configuration.schema';
import type { ConfigurationState } from '@/types/configuration';

const STORAGE_KEY = 'canopy_tent_configurator_state_v1';

export function saveConfigurationToStorage(config: ConfigurationState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const serialized = JSON.stringify(config);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    // Quota exceeded (e.g. very large uploaded image) — silently fall back without breaking app
    return false;
  }
}

export function loadConfigurationFromStorage(): {
  readonly data: ConfigurationState | null;
  readonly error: string | null;
} {
  if (typeof window === 'undefined') {
    return { data: null, error: null };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { data: null, error: null };
    const parsedJson: unknown = JSON.parse(raw);
    return validateConfigurationPayload(parsedJson);
  } catch {
    return {
      data: null,
      error: 'Saved draft could not be read and was reset to defaults.',
    };
  }
}

export function validateConfigurationPayload(payload: unknown): {
  readonly data: ConfigurationState | null;
  readonly error: string | null;
} {
  const result = configurationStateSchema.safeParse(payload);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    return {
      data: null,
      error: firstIssue
        ? `Invalid configuration data (${firstIssue.path.join('.') || 'root'}): ${firstIssue.message}`
        : 'Invalid configuration JSON structure.',
    };
  }
  return {
    data: result.data as ConfigurationState,
    error: null,
  };
}

export function downloadConfigurationJson(config: ConfigurationState): void {
  const blob = new Blob([JSON.stringify(config, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `tent-config-${config.designId}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
