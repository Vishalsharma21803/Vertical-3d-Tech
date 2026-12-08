import { useCallback, useEffect, useRef, useState } from 'react';
import { parseUntrustedUrlParams } from '@/schemas/urlParams.schema';
import { loadConfigurationFromStorage } from '@/services/storageService';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { ValidatedUrlParams } from '@/types/embed';

/**
 * Parses and validates untrusted URL parameters, hydrates saved local draft once on standalone boot,
 * and handles programmatic navigation + browser Back/Forward (popstate) cleanly.
 */
export function useUrlSync(): {
  readonly urlState: ValidatedUrlParams;
  readonly navigate: (nextRoute: 'configurator' | 'shopify-demo') => void;
} {
  const [urlState, setUrlState] = useState<ValidatedUrlParams>(() =>
    parseUntrustedUrlParams(window.location.search, window.location.pathname)
  );
  const initializedRef = useRef(false);

  const hydrateFromUrlOptions = useConfiguratorStore((s) => s.hydrateFromUrlOptions);
  const loadConfiguration = useConfiguratorStore((s) => s.loadConfiguration);
  const setStatusBanner = useConfiguratorStore((s) => s.setStatusBanner);

  // Initial boot: restore saved draft (standalone only), then layer explicit URL overrides on top
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      if (!urlState.embed) {
        const stored = loadConfigurationFromStorage();
        if (stored.data) {
          loadConfiguration(stored.data);
          // Don't clutter initial boot with "Loaded configuration" banner unless URL had warnings
          setStatusBanner(null);
        } else if (stored.error) {
          setStatusBanner(stored.error);
        }
      }
      hydrateFromUrlOptions(urlState);
      return;
    }

    // Subsequent popstate changes: only apply options if the URL explicitly carried query params
    if (urlState.hasExplicitOptions || urlState.warnings.length > 0) {
      hydrateFromUrlOptions(urlState);
    }
  }, [
    urlState,
    hydrateFromUrlOptions,
    loadConfiguration,
    setStatusBanner,
  ]);

  useEffect(() => {
    const onPopState = (): void => {
      setUrlState(
        parseUntrustedUrlParams(window.location.search, window.location.pathname)
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: 'configurator' | 'shopify-demo') => {
    const targetPath = nextRoute === 'shopify-demo' ? '/shopify-demo' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setUrlState(parseUntrustedUrlParams(window.location.search, targetPath));
  }, []);

  return { urlState, navigate };
}
