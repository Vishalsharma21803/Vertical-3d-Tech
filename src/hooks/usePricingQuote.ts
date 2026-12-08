import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PricingServiceError,
  PricingValidationError,
  pricingService,
} from '@/services/pricingService';
import {
  selectPricingRequestInput,
  useConfiguratorStore,
} from '@/store/configuratorStore';
import type { PricingQueryState, PricingRequestInput } from '@/types/pricing';
import { canonicalizePricingRequest } from '@/utils/canonicalize';

/**
 * Fetches dynamic pricing from PricingService using a canonicalized cache key.
 * Keyed strictly by `canonical.cacheKey` so dragging/repositioning layers NEVER re-fires pricing requests.
 */
export function usePricingQuote(): PricingQueryState & {
  readonly retry: () => void;
} {
  const productId = useConfiguratorStore((s) => s.productId);
  const size = useConfiguratorStore((s) => s.size);
  const frame = useConfiguratorStore((s) => s.frame);
  const sideWalls = useConfiguratorStore((s) => s.sideWalls);
  const halfWalls = useConfiguratorStore((s) => s.halfWalls);
  const rushProduction = useConfiguratorStore((s) => s.rushProduction);
  const quantity = useConfiguratorStore((s) => s.quantity);
  const panelColors = useConfiguratorStore((s) => s.panelColors);
  const layers = useConfiguratorStore((s) => s.layers);

  const [retryNonce, setRetryNonce] = useState(0);
  const [state, setState] = useState<PricingQueryState>({
    status: 'loading',
    quote: null,
    error: null,
    isStale: false,
    lastCacheKey: null,
  });

  const requestInput: PricingRequestInput = useMemo(
    () =>
      selectPricingRequestInput({
        productId,
        size,
        frame,
        sideWalls,
        halfWalls,
        rushProduction,
        quantity,
        panelColors,
        layers,
      }),
    [
      productId,
      size,
      frame,
      sideWalls,
      halfWalls,
      rushProduction,
      quantity,
      panelColors,
      layers,
    ]
  );

  const canonical = useMemo(
    () => canonicalizePricingRequest(requestInput),
    [requestInput]
  );

  const latestInputRef = useRef<PricingRequestInput>(requestInput);
  latestInputRef.current = requestInput;

  const latestKeyRef = useRef<string>(canonical.cacheKey);
  latestKeyRef.current = canonical.cacheKey;

  useEffect(() => {
    const controller = new AbortController();

    setState((prev) => ({
      ...prev,
      status: 'loading',
      isStale: Boolean(prev.quote && prev.lastCacheKey !== canonical.cacheKey),
      error: null,
    }));

    pricingService
      .getQuote(latestInputRef.current, controller.signal)
      .then((quote) => {
        if (controller.signal.aborted || latestKeyRef.current !== canonical.cacheKey) {
          return;
        }
        setState({
          status: 'success',
          quote,
          error: null,
          isStale: false,
          lastCacheKey: canonical.cacheKey,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof PricingValidationError || err instanceof PricingServiceError
            ? err.message
            : 'Unable to calculate pricing right now. Please retry.';
        setState((prev) => ({
          status: 'error',
          quote: prev.quote,
          error: message,
          isStale: true,
          lastCacheKey: prev.lastCacheKey,
        }));
      });

    return () => controller.abort();
  }, [canonical.cacheKey, retryNonce]);

  const retry = useCallback(() => {
    pricingService.clearCache();
    setRetryNonce((n) => n + 1);
  }, []);

  return { ...state, retry };
}
