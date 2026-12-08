import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  Code2,
  FileDown,
  Loader2,
  Moon,
  ShoppingCart,
  Sun,
  X,
} from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { StudioTheme } from '@/hooks/useTheme';
import { getDefaultProduct } from '@/products/registry';
import { iframeSaveAndExitMessageSchema } from '@/schemas/embedMessage.schema';
import { pricingService } from '@/services/pricingService';
import type { IframeOutboundMessage } from '@/types/embed';
import type { PricingQuote } from '@/types/pricing';
import type {
  CameraPresetId,
  FrameOptionId,
  HalfWallOptionId,
  SideWallOptionId,
  TentSizeId,
} from '@/types/product';
import { areHalfWallsCompatible, reconcileWallOptions } from '@/utils/canonicalize';
import { formatCurrencyUsd } from '@/utils/uvGeometry';
import { StorefrontProductPreview } from './StorefrontProductPreview';

type SavedDesignMessage = Extract<IframeOutboundMessage, { type: 'TENT_SAVE_AND_EXIT' }>;
type PreviewAngleKey = 'front' | 'back' | 'left' | 'right';

const ANGLE_OPTIONS: readonly { readonly key: PreviewAngleKey; readonly label: string }[] = [
  { key: 'front', label: 'Front' },
  { key: 'back', label: 'Back' },
  { key: 'left', label: 'Left' },
  { key: 'right', label: 'Right' },
];

export interface ShopifyStorefrontDemoProps {
  readonly theme: StudioTheme;
  readonly onToggleTheme: () => void;
  readonly onBackToStudio: () => void;
}

/**
 * Interactive Shopify Storefront PDP replicating the custom canopy tent shopping experience:
 * - Variant pills with mutual-exclusion rules & live dynamic PricingService quote
 * - Launches the embedded configurator directly in 3D mode (mode=3d) inside a clean modal
 * - Receives Zod-validated TENT_SAVE_AND_EXIT postMessage with 4-angle 3D gallery & cart payload
 */
export function ShopifyStorefrontDemo({
  theme,
  onToggleTheme,
  onBackToStudio,
}: ShopifyStorefrontDemoProps) {
  const product = getDefaultProduct();

  const [size, setSize] = useState<TentSizeId>('6.5x6.5');
  const [frame, setFrame] = useState<FrameOptionId>('standard_frame');
  const [sideWalls, setSideWalls] = useState<SideWallOptionId>('none');
  const [halfWalls, setHalfWalls] = useState<HalfWallOptionId>('none');
  const [rushProduction, setRushProduction] = useState(false);

  const [quote, setQuote] = useState<PricingQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [quoteRetryNonce, setQuoteRetryNonce] = useState(0);

  const [iframeOpen, setIframeOpen] = useState(false);
  const [savedDesign, setSavedDesign] = useState<SavedDesignMessage | null>(null);
  const [activeAngle, setActiveAngle] = useState<CameraPresetId>('orbit');
  const [cartItems, setCartItems] = useState<SavedDesignMessage[]>([]);
  const [cartModalOpen, setCartModalOpen] = useState(false);

  const halfWallsAllowed = areHalfWallsCompatible(sideWalls);

  const savedDesignOutOfSync = useMemo(() => {
    if (!savedDesign) return false;
    const cfg = savedDesign.configuration;
    return (
      cfg.size !== size ||
      cfg.frame !== frame ||
      cfg.sideWalls !== sideWalls ||
      cfg.halfWalls !== halfWalls ||
      cfg.rushProduction !== rushProduction
    );
  }, [savedDesign, size, frame, sideWalls, halfWalls, rushProduction]);

  useEffect(() => {
    if (!iframeOpen) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setIframeOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [iframeOpen]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingQuote(true);
    setQuoteError(null);

    pricingService
      .getQuote(
        {
          productId: product.id,
          size,
          frame,
          sideWalls,
          halfWalls,
          rushProduction,
          quantity: 1,
          customizedPanels: [],
          customColorCount:
            savedDesign && !savedDesignOutOfSync
              ? new Set(Object.values(savedDesign.configuration.panelColors)).size
              : 1,
          textLayerCount:
            savedDesign && !savedDesignOutOfSync ? savedDesign.textCount : 0,
          imageLayerCount:
            savedDesign && !savedDesignOutOfSync ? savedDesign.imageCount : 0,
        },
        controller.signal
      )
      .then((res) => {
        if (!controller.signal.aborted) {
          setQuote(res);
          setLoadingQuote(false);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setQuoteError('Unable to fetch product pricing. Please retry.');
        setLoadingQuote(false);
      });

    return () => controller.abort();
  }, [
    product.id,
    size,
    frame,
    sideWalls,
    halfWalls,
    rushProduction,
    savedDesign,
    savedDesignOutOfSync,
    quoteRetryNonce,
  ]);

  useEffect(() => {
    const onMessage = (event: MessageEvent): void => {
      if (event.origin !== window.location.origin) return;
      const raw = event.data as { type?: unknown } | null;
      if (!raw || typeof raw !== 'object') return;

      if (raw.type === 'TENT_SAVE_AND_EXIT') {
        const parsed = iframeSaveAndExitMessageSchema.safeParse(raw);
        if (!parsed.success) return;
        const data = parsed.data as SavedDesignMessage;
        setSavedDesign(data);
        setActiveAngle('orbit');
        setSize(data.configuration.size);
        setFrame(data.configuration.frame);
        setSideWalls(data.configuration.sideWalls);
        setHalfWalls(data.configuration.halfWalls);
        setRushProduction(data.configuration.rushProduction);
        setQuote(data.quote);
        setIframeOpen(false);
      } else if (raw.type === 'TENT_CONFIGURATOR_CLOSE') {
        setIframeOpen(false);
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Open configurator directly in 3D mode first when launching from the storefront
  const iframeUrl = useMemo(() => {
    const params = new URLSearchParams({
      embed: 'true',
      mode: '3d',
      size,
      frame,
      sideWalls,
      halfWalls,
      rush: String(rushProduction),
      parent_origin: window.location.origin,
    });
    return `/?${params.toString()}`;
  }, [size, frame, sideWalls, halfWalls, rushProduction]);

  const handleSideWallSelect = (nextSide: SideWallOptionId): void => {
    const reconciled = reconcileWallOptions(nextSide, halfWalls);
    setSideWalls(reconciled.sideWalls);
    setHalfWalls(reconciled.halfWalls);
  };

  const handleRetryQuote = useCallback(() => {
    pricingService.clearCache();
    setQuoteRetryNonce((n) => n + 1);
  }, []);

  const handleAddToCart = (): void => {
    if (!savedDesign || savedDesignOutOfSync) {
      setIframeOpen(true);
      return;
    }
    setCartItems((prev) => [savedDesign, ...prev]);
    setCartModalOpen(true);
  };

  const handleDownloadSavedPdf = async (): Promise<void> => {
    if (!savedDesign) return;
    const { downloadProductionSummaryPdf } = await import('@/engine/pdfGenerator');
    downloadProductionSummaryPdf({
      configuration: savedDesign.configuration,
      quote: savedDesign.quote,
      previews: savedDesign.previews,
    });
  };

  const activeVariant = product.variants[size];
  const displayPrice = quote?.totalPrice ?? null;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-ink-primary)]">
      {/* Storefront Header */}
      <header className="bg-[#18181b] text-[#fafafa] border-b-2 border-[var(--color-brand-gold)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToStudio}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">3D Studio</span>
            </button>
            <span className="text-[#52525b]" aria-hidden="true">|</span>
            <span className="text-sm font-bold tracking-tight truncate">
              Apex Displays
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-pill)] bg-[#27272a] hover:bg-[#3f3f46] text-[#e4e4e7] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setCartModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-pill)] bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#fafafa] cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-[var(--color-brand-gold)]" aria-hidden="true" />
              <span>Cart ({cartItems.length})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Product Page Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-8 pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Live Reactive 3D Product Gallery (updates on every Size/Frame/Wall click!) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-[var(--radius-xl)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-4 sm:p-5 shadow-xs">
              <StorefrontProductPreview
                size={size}
                frame={frame}
                sideWalls={sideWalls}
                halfWalls={halfWalls}
                panelColors={savedDesign?.configuration.panelColors}
                layers={savedDesign?.configuration.layers}
                activeAngle={activeAngle}
                onSelectAngle={setActiveAngle}
                paused={iframeOpen}
                onOpenCustomizer={() => setIframeOpen(true)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] border-l-2 border-l-[var(--color-brand-gold)]">
                <p className="font-semibold">Production Time</p>
                <p className="text-[var(--color-ink-secondary)] mt-0.5">
                  {rushProduction ? '24-Hour Rush' : '2 Business Days'}
                </p>
              </div>
              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] border-l-2 border-l-[var(--color-brand-gold)]">
                <p className="font-semibold">Delivery Window</p>
                <p className="text-[var(--color-ink-secondary)] mt-0.5">
                  {quote?.estimatedDeliveryWindow ?? '5–7 Business Days'}
                </p>
              </div>
              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] border-l-2 border-l-[var(--color-brand-gold)]">
                <p className="font-semibold">Frame Warranty</p>
                <p className="text-[var(--color-ink-secondary)] mt-0.5">
                  Lifetime Aluminum
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Product Variant Selector Card */}
          <div className="lg:col-span-6 rounded-[var(--radius-xl)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-5 sm:p-6 space-y-5 shadow-xs">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink-primary)]">
                {activeVariant.name}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[var(--color-ink-secondary)]">
                {product.tagline}
              </p>
              <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                {loadingQuote && displayPrice === null ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-muted)]">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Fetching live price...
                  </span>
                ) : (
                  <span className="text-2xl font-bold tabular-nums">
                    {displayPrice !== null ? formatCurrencyUsd(displayPrice) : '--'}
                  </span>
                )}
                {quote ? (
                  <span className="text-xs text-[var(--color-ink-muted)]">
                    No setup fees · Free digital proof
                  </span>
                ) : null}
              </div>
              {quoteError ? (
                <div className="mt-2">
                  <AlertBanner
                    tone="error"
                    message={quoteError}
                    actionLabel="Retry"
                    onAction={handleRetryQuote}
                  />
                </div>
              ) : null}
            </div>

            {/* Size pills */}
            <fieldset className="border-0 p-0 m-0 space-y-2">
              <legend className="block text-xs font-semibold text-[var(--color-ink-primary)]">
                Tent Size
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {(['5x5', '6.5x6.5', '8x8'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    aria-pressed={size === s}
                    className={[
                      'py-2.5 px-3 rounded-[var(--radius-md)] border text-xs font-semibold cursor-pointer transition-[background-color,border-color,color] duration-150',
                      size === s
                        ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)] border-[var(--color-accent-primary)]'
                        : 'bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] border-[var(--color-border-default)] hover:bg-[var(--color-bg-subtle)]',
                    ].join(' ')}
                  >
                    {product.variants[s].shortLabel}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Frame pills */}
            <fieldset className="border-0 p-0 m-0 space-y-2">
              <legend className="block text-xs font-semibold text-[var(--color-ink-primary)]">
                Frame Kit
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.frameOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFrame(opt.id)}
                    aria-pressed={frame === opt.id}
                    className={[
                      'py-2 px-3 rounded-[var(--radius-md)] border text-xs font-medium cursor-pointer transition-[background-color,border-color,color] duration-150',
                      frame === opt.id
                        ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)] border-[var(--color-accent-primary)]'
                        : 'bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] border-[var(--color-border-default)] hover:bg-[var(--color-bg-subtle)]',
                    ].join(' ')}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Side walls pills */}
            <fieldset className="border-0 p-0 m-0 space-y-2">
              <legend className="block text-xs font-semibold text-[var(--color-ink-primary)]">
                Full Side Walls
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.sideWallOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSideWallSelect(opt.id)}
                    aria-pressed={sideWalls === opt.id}
                    className={[
                      'py-2 px-3 rounded-[var(--radius-md)] border text-xs font-medium cursor-pointer transition-[background-color,border-color,color] duration-150',
                      sideWalls === opt.id
                        ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)] border-[var(--color-accent-primary)]'
                        : 'bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] border-[var(--color-border-default)] hover:bg-[var(--color-bg-subtle)]',
                    ].join(' ')}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Half walls pills (with strikethrough mutual exclusion) */}
            <fieldset className="border-0 p-0 m-0 space-y-2">
              <legend className="block text-xs font-semibold text-[var(--color-ink-primary)]">
                Half Walls (Set of 2)
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.halfWallOptions.map((opt) => {
                  const unavailable = !halfWallsAllowed && opt.id !== 'none';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={unavailable}
                      onClick={() => setHalfWalls(opt.id)}
                      aria-pressed={halfWalls === opt.id}
                      className={[
                        'py-2 px-3 rounded-[var(--radius-md)] border text-xs font-medium transition-[background-color,border-color,color] duration-150',
                        unavailable
                          ? 'strikethrough-option cursor-not-allowed border-[var(--color-border-default)]'
                          : halfWalls === opt.id
                            ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)] border-[var(--color-accent-primary)] cursor-pointer'
                            : 'bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] border-[var(--color-border-default)] hover:bg-[var(--color-bg-subtle)] cursor-pointer',
                      ].join(' ')}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
              {!halfWallsAllowed ? (
                <p className="text-[11px] text-[var(--color-warning)]">
                  Half walls are unavailable when 3 full side walls are selected.
                </p>
              ) : null}
            </fieldset>

            {savedDesignOutOfSync ? (
              <AlertBanner
                tone="warning"
                message="You changed product options after saving your 3D design. Re-open Customize Your Tent and click Save & Exit to update your proofs."
                actionLabel="Update Design"
                onAction={() => setIframeOpen(true)}
              />
            ) : null}

            {/* Primary Add to Cart + Prominent 3D Preview Trigger */}
            <div className="pt-2 space-y-3">
              <Button variant="gold" size="lg" fullWidth onClick={handleAddToCart}>
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                <span>
                  {savedDesign && !savedDesignOutOfSync
                    ? 'Add Custom Tent to Cart'
                    : savedDesignOutOfSync
                      ? 'Refresh Design & Add to Cart'
                      : 'Customize in 3D & Add to Cart'}
                </span>
              </Button>

              <div className="border-t-2 border-[var(--color-brand-gold)] pt-3">
                <button
                  type="button"
                  onClick={() => setIframeOpen(true)}
                  className="w-full py-3 px-4 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] hover:bg-[var(--color-bg-muted)] flex items-center justify-between text-xs font-semibold text-[var(--color-ink-primary)] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Box className="w-4 h-4 text-[var(--color-brand-gold)]" aria-hidden="true" />
                    <span>3D Preview | Customize Your Tent</span>
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Saved Design Return Card with clean padded thumbnails */}
            {savedDesign && !savedDesignOutOfSync ? (
              <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-success-bg)] border border-[var(--color-success-border)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-success)] inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Your tent design is ready!</span>
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--color-ink-secondary)]">
                      Size: {savedDesign.size} · Design ID: {savedDesign.designId} · Text:{' '}
                      {savedDesign.textCount} · Logos: {savedDesign.imageCount} · Customized panels:{' '}
                      {savedDesign.customizedSidesCount}/8
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleDownloadSavedPdf}
                  >
                    <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PDF</span>
                  </Button>
                </div>
                <div className="grid grid-cols-4 gap-2.5">
                  {ANGLE_OPTIONS.map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveAngle(key)}
                      className="p-2 aspect-square rounded-[var(--radius-md)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] hover:border-[var(--color-border-strong)] cursor-pointer flex items-center justify-center"
                      title={`Preview ${label} view`}
                    >
                      <img
                        src={savedDesign.previews[key]}
                        alt={`${label} saved preview`}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </main>

      {/* Persistent Dark Sticky Bottom Bar */}
      <footer className="fixed bottom-0 inset-x-0 z-20 bg-[#18181b] text-[#fafafa] border-t border-white/10">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 sm:h-16 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{activeVariant.name}</p>
            <p className="text-[11px] text-[#a1a1aa] truncate">
              {product.frameOptions.find((f) => f.id === frame)?.shortLabel} /{' '}
              {product.sideWallOptions.find((s) => s.id === sideWalls)?.shortLabel} /{' '}
              {product.halfWallOptions.find((h) => h.id === halfWalls)?.shortLabel}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            <span className="text-sm sm:text-base font-bold tabular-nums">
              {displayPrice !== null ? formatCurrencyUsd(displayPrice) : '--'}
            </span>
            <Button variant="gold" size="md" onClick={handleAddToCart}>
              {savedDesign && !savedDesignOutOfSync ? 'Add to Cart' : 'Customize in 3D'}
            </Button>
          </div>
        </div>
      </footer>

      {/* Clean Customer-Facing Fullscreen Customizer Modal (zero dev/iframe URL text exposed!) */}
      {iframeOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="3D Canopy Tent Customizer"
          className="fixed inset-0 z-50 flex flex-col bg-[var(--color-bg-surface)]"
        >
          <div className="h-11 px-4 flex items-center justify-between border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
            <div className="flex items-center gap-2 min-w-0">
              <Box className="w-4 h-4 text-[var(--color-brand-gold)] shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-[var(--color-ink-primary)] truncate">
                {activeVariant.name} — Interactive 3D &amp; 2D Studio
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIframeOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-medium text-[var(--color-ink-primary)] hover:bg-[var(--color-bg-muted)] cursor-pointer shrink-0"
            >
              <span>Close</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <iframe
            src={iframeUrl}
            title="Custom Canopy Tent Configurator"
            className="flex-1 w-full border-0"
          />
        </div>
      ) : null}

      {/* Shopping Cart Modal */}
      <Modal
        open={cartModalOpen}
        onClose={() => setCartModalOpen(false)}
        title={`Shopping Cart (${cartItems.length})`}
        subtitle="Review your customized canopy tent items and Shopify order details."
      >
        {cartItems.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-secondary)] py-6 text-center">
            Your cart is empty. Customize a tent in 3D and click Save &amp; Exit to add it.
          </p>
        ) : (
          <div className="space-y-4">
            {cartItems.map((item, idx) => (
              <div
                key={`${item.designId}-${idx}`}
                className="p-4 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 p-1.5 rounded-[var(--radius-md)] bg-[var(--color-bg-canvas)] border border-[var(--color-border-subtle)] shrink-0 flex items-center justify-center">
                    <img
                      src={item.previews.front}
                      alt={item.summary}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {item.summary}
                    </p>
                    <p className="text-xs text-[var(--color-ink-secondary)]">
                      Design ID: {item.designId} · SKU: {item.shopifyPayload.sku}
                    </p>
                  </div>
                  <span className="text-sm font-bold tabular-nums shrink-0">
                    {formatCurrencyUsd(item.quote.totalPrice)}
                  </span>
                </div>

                <details className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] overflow-hidden">
                  <summary className="px-3 py-2 text-xs font-medium text-[var(--color-ink-secondary)] bg-[var(--color-bg-subtle)] cursor-pointer inline-flex items-center gap-1.5 w-full">
                    <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View Shopify Cart Line-Item Payload</span>
                  </summary>
                  <pre className="p-3 bg-[var(--color-code-bg)] text-[var(--color-code-ink)] text-[11px] font-mono overflow-x-auto max-h-48 m-0">
                    {JSON.stringify(item.shopifyPayload, null, 2)}
                  </pre>
                </details>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
