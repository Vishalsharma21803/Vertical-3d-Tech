import {
  AlertCircle,
  Box,
  FileDown,
  Layers,
  Loader2,
  Moon,
  RefreshCw,
  ShoppingBag,
  Store,
  Sun,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { StudioTheme } from '@/hooks/useTheme';
import { getDefaultProduct, getProductById, getProductVariant } from '@/products/registry';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { PricingQueryState } from '@/types/pricing';
import { formatCurrencyUsd } from '@/utils/uvGeometry';

export interface TopToolbarProps {
  readonly embed: boolean;
  readonly theme: StudioTheme;
  readonly onToggleTheme: () => void;
  readonly pricing: PricingQueryState & { readonly retry: () => void };
  readonly isExporting: boolean;
  readonly onDownloadPdf: () => void;
  readonly onSaveAndExit: () => void;
  readonly onOpenStorefrontDemo?: () => void;
}

export function TopToolbar({
  embed,
  theme,
  onToggleTheme,
  pricing,
  isExporting,
  onDownloadPdf,
  onSaveAndExit,
  onOpenStorefrontDemo,
}: TopToolbarProps) {
  const productId = useConfiguratorStore((s) => s.productId);
  const viewMode = useConfiguratorStore((s) => s.viewMode);
  const setViewMode = useConfiguratorStore((s) => s.setViewMode);
  const size = useConfiguratorStore((s) => s.size);
  const setActiveTab = useConfiguratorStore((s) => s.setActiveTab);

  const product = getProductById(productId) ?? getDefaultProduct();
  const variant = getProductVariant(product, size);
  const pricingReady =
    pricing.status === 'success' && !pricing.isStale && Boolean(pricing.quote);

  return (
    <header className="relative z-30 min-h-14 px-2.5 sm:px-5 py-1.5 flex items-center justify-between gap-2 bg-[var(--color-bg-surface)] border-b border-[var(--color-border-subtle)]">
      {/* Left: Prominently highlighted 3D Preview | 2D Editor mode switcher */}
      <div className="flex items-center gap-2 min-w-0">
        <div
          role="group"
          aria-label="Switch between 3D Preview and 2D Editor"
          className="inline-flex items-center p-1 rounded-[var(--radius-pill)] bg-[var(--color-bg-muted)] border border-[var(--color-border-default)] shadow-2xs"
        >
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            aria-pressed={viewMode === '3d'}
            className={[
              'inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-[var(--radius-pill)] text-xs font-semibold cursor-pointer transition-[background-color,color,box-shadow] duration-150 whitespace-nowrap',
              viewMode === '3d'
                ? 'bg-[var(--color-brand-gold)] text-[var(--color-brand-gold-ink)] shadow-sm'
                : 'text-[var(--color-ink-primary)] hover:bg-[var(--color-bg-hover)]',
            ].join(' ')}
          >
            <Box className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>3D</span>
            <span className="hidden sm:inline">Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            aria-pressed={viewMode === '2d'}
            className={[
              'inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-[var(--radius-pill)] text-xs font-semibold cursor-pointer transition-[background-color,color,box-shadow] duration-150 whitespace-nowrap',
              viewMode === '2d'
                ? 'bg-[var(--color-brand-gold)] text-[var(--color-brand-gold-ink)] shadow-sm'
                : 'text-[var(--color-ink-primary)] hover:bg-[var(--color-bg-hover)]',
            ].join(' ')}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>2D</span>
            <span className="hidden sm:inline">Editor</span>
          </button>
        </div>

        {!embed && onOpenStorefrontDemo ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenStorefrontDemo}
            title="Preview Storefront Product Page"
            className="shrink-0"
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Storefront</span>
          </Button>
        ) : null}
      </div>

      {/* Center: Studio context subtitle + size badge */}
      <div className="hidden xl:flex items-center gap-2 text-xs text-[var(--color-ink-muted)] font-medium min-w-0">
        <span className="truncate">
          {viewMode === '3d'
            ? 'Interactive 3D Preview — Switch to 2D Editor to position artwork'
            : '2D Canopy Designer — Switch to 3D Preview to inspect all angles'}
        </span>
        <span className="px-2.5 py-0.5 rounded-[var(--radius-pill)] bg-[var(--color-bg-muted)] text-[var(--color-ink-primary)] font-semibold shrink-0">
          {variant.shortLabel}
        </span>
      </div>

      {/* Right: Theme toggle + Dynamic Pricing Pill + PDF + Save */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)] cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {pricing.status === 'error' ? (
          <button
            type="button"
            onClick={pricing.retry}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[var(--radius-pill)] bg-[var(--color-danger-bg)] border border-[var(--color-danger-border)] text-xs font-medium text-[var(--color-danger)] hover:opacity-85 cursor-pointer"
            title={pricing.error ?? 'Pricing failed — click to retry'}
          >
            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Quote error</span>
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveTab('configure')}
            title="View itemized pricing & product options"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-[var(--radius-pill)] bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] hover:bg-[var(--color-bg-muted)] text-xs font-semibold text-[var(--color-ink-primary)] cursor-pointer tabular-nums"
          >
            {pricing.status === 'loading' || pricing.isStale ? (
              <Loader2
                className="w-3 h-3 animate-spin text-[var(--color-ink-muted)]"
                aria-hidden="true"
              />
            ) : null}
            <span>
              {pricing.quote
                ? formatCurrencyUsd(pricing.quote.totalPrice)
                : '...'}
            </span>
          </button>
        )}

        <Button
          variant="secondary"
          size="sm"
          disabled={isExporting || !pricingReady}
          onClick={onDownloadPdf}
          title={
            pricingReady
              ? 'Download Production Summary PDF'
              : 'Wait for pricing quote before exporting PDF'
          }
          className="inline-flex"
        >
          <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">PDF</span>
        </Button>

        <Button
          variant="primary"
          size="sm"
          disabled={isExporting || !pricingReady}
          onClick={onSaveAndExit}
          title={
            pricingReady
              ? undefined
              : 'Resolve or wait for live quote before saving'
          }
          className="rounded-[var(--radius-pill)] px-3 sm:px-4"
        >
          {isExporting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">
            {embed ? 'Save & Exit' : 'Save & Cart'}
          </span>
          <span className="sm:hidden">Save</span>
        </Button>
      </div>
    </header>
  );
}
