import { useEffect } from 'react';
import {
  postToParentHost,
  subscribeToParentMessages,
} from '@/services/iframeBridge';
import { validateConfigurationPayload } from '@/services/storageService';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { PricingQuote } from '@/types/pricing';

export function useIframeSync(
  embed: boolean,
  parentOrigin: string | null,
  parentOriginInvalid: boolean,
  quote: PricingQuote | null
): void {
  const designId = useConfiguratorStore((s) => s.designId);
  const size = useConfiguratorStore((s) => s.size);
  const setSize = useConfiguratorStore((s) => s.setSize);
  const setFrame = useConfiguratorStore((s) => s.setFrame);
  const setSideWalls = useConfiguratorStore((s) => s.setSideWalls);
  const setHalfWalls = useConfiguratorStore((s) => s.setHalfWalls);
  const setQuantity = useConfiguratorStore((s) => s.setQuantity);
  const setRushProduction = useConfiguratorStore((s) => s.setRushProduction);
  const loadConfiguration = useConfiguratorStore((s) => s.loadConfiguration);
  const setStatusBanner = useConfiguratorStore((s) => s.setStatusBanner);

  // Notify host page when embedded configurator is ready
  useEffect(() => {
    if (!embed || parentOriginInvalid) return;
    postToParentHost(
      {
        type: 'TENT_CONFIGURATOR_READY',
        designId,
        size,
      },
      parentOrigin,
      parentOriginInvalid
    );
  }, [embed, designId, size, parentOrigin, parentOriginInvalid]);

  // Notify host page whenever pricing updates
  useEffect(() => {
    if (!embed || parentOriginInvalid || !quote) return;
    postToParentHost(
      {
        type: 'TENT_PRICE_UPDATED',
        designId,
        totalPrice: quote.totalPrice,
        unitPrice: quote.unitPrice,
        currency: quote.currency,
        quoteId: quote.quoteId,
      },
      parentOrigin,
      parentOriginInvalid
    );
  }, [embed, designId, parentOrigin, parentOriginInvalid, quote]);

  // Listen for Zod-validated inbound host commands ONLY in valid embedded mode
  useEffect(() => {
    return subscribeToParentMessages(
      {
        enabled: embed,
        allowedOrigin: parentOrigin,
        parentOriginInvalid,
      },
      (message) => {
        if (message.type === 'TENT_SET_OPTIONS') {
          const p = message.payload;
          if (p.size) setSize(p.size);
          if (p.frame) setFrame(p.frame);
          if (p.sideWalls) setSideWalls(p.sideWalls);
          if (p.halfWalls) setHalfWalls(p.halfWalls);
          if (typeof p.quantity === 'number') setQuantity(p.quantity);
          if (typeof p.rushProduction === 'boolean') {
            setRushProduction(p.rushProduction);
          }
        } else if (message.type === 'TENT_LOAD_CONFIGURATION') {
          const validated = validateConfigurationPayload(message.payload);
          if (validated.data) {
            loadConfiguration(validated.data);
          } else if (validated.error) {
            setStatusBanner(validated.error);
          }
        }
      }
    );
  }, [
    embed,
    parentOrigin,
    parentOriginInvalid,
    setSize,
    setFrame,
    setSideWalls,
    setHalfWalls,
    setQuantity,
    setRushProduction,
    loadConfiguration,
    setStatusBanner,
  ]);
}
