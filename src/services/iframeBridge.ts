import { iframeInboundMessageSchema } from '@/schemas/embedMessage.schema';
import type { IframeInboundMessage, IframeOutboundMessage } from '@/types/embed';

/**
 * Typed, origin-safe window.postMessage bridge for embedding the configurator in Shopify or any host site.
 * When parentOriginInvalid is true, all outbound and inbound iframe messaging is strictly blocked.
 */
export function postToParentHost(
  message: IframeOutboundMessage,
  targetOrigin: string | null,
  parentOriginInvalid = false
): boolean {
  if (typeof window === 'undefined' || window.parent === window) {
    return false;
  }
  if (parentOriginInvalid) {
    return false;
  }
  const safeOrigin = targetOrigin ?? window.location.origin;
  try {
    window.parent.postMessage(message, safeOrigin);
    return true;
  } catch {
    return false;
  }
}

export function subscribeToParentMessages(
  options: {
    readonly enabled: boolean;
    readonly allowedOrigin: string | null;
    readonly parentOriginInvalid: boolean;
  },
  onMessage: (message: IframeInboundMessage) => void
): () => void {
  if (
    typeof window === 'undefined' ||
    !options.enabled ||
    options.parentOriginInvalid
  ) {
    return () => {};
  }

  // Strictly enforce origin check: explicit parent_origin or same-origin fallback (never wildcard inbound)
  const expectedOrigin = options.allowedOrigin ?? window.location.origin;

  const handler = (event: MessageEvent): void => {
    if (event.origin !== expectedOrigin) {
      return;
    }
    const parsed = iframeInboundMessageSchema.safeParse(event.data);
    if (parsed.success) {
      onMessage(parsed.data as IframeInboundMessage);
    }
  };

  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}
