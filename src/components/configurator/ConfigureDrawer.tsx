import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  RefreshCw,
  Upload,
  Zap,
} from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { FieldError } from '@/components/ui/FieldError';
import { VALIDATION_LIMITS } from '@/constants/validation';
import { getDefaultProduct, getProductById } from '@/products/registry';
import { designNotesSchema, quantityFormSchema } from '@/schemas/layerForm.schema';
import {
  downloadConfigurationJson,
  validateConfigurationPayload,
} from '@/services/storageService';
import {
  selectSerializableConfiguration,
  useConfiguratorStore,
} from '@/store/configuratorStore';
import type { PricingQueryState } from '@/types/pricing';
import type { TentSizeId } from '@/types/product';
import { areHalfWallsCompatible } from '@/utils/canonicalize';
import { parseSafeBoundedInteger } from '@/utils/safeNumber';
import { formatCurrencyUsd } from '@/utils/uvGeometry';

export interface ConfigureDrawerProps {
  readonly pricing: PricingQueryState & { readonly retry: () => void };
}

export function ConfigureDrawer({ pricing }: ConfigureDrawerProps) {
  const productId = useConfiguratorStore((s) => s.productId);
  const size = useConfiguratorStore((s) => s.size);
  const frame = useConfiguratorStore((s) => s.frame);
  const sideWalls = useConfiguratorStore((s) => s.sideWalls);
  const halfWalls = useConfiguratorStore((s) => s.halfWalls);
  const rushProduction = useConfiguratorStore((s) => s.rushProduction);
  const quantity = useConfiguratorStore((s) => s.quantity);
  const designNotes = useConfiguratorStore((s) => s.designNotes);

  const setSize = useConfiguratorStore((s) => s.setSize);
  const setFrame = useConfiguratorStore((s) => s.setFrame);
  const setSideWalls = useConfiguratorStore((s) => s.setSideWalls);
  const setHalfWalls = useConfiguratorStore((s) => s.setHalfWalls);
  const setRushProduction = useConfiguratorStore((s) => s.setRushProduction);
  const setQuantity = useConfiguratorStore((s) => s.setQuantity);
  const setDesignNotes = useConfiguratorStore((s) => s.setDesignNotes);
  const loadConfiguration = useConfiguratorStore((s) => s.loadConfiguration);

  const [qtyDraft, setQtyDraft] = useState(String(quantity));
  const [qtyError, setQtyError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setQtyDraft(String(quantity));
    setQtyError(null);
  }, [quantity]);

  const product = getProductById(productId) ?? getDefaultProduct();
  const sizes: readonly TentSizeId[] = ['5x5', '6.5x6.5', '8x8'];
  const halfWallAllowed = areHalfWallsCompatible(sideWalls);

  const handleQuantityChange = (raw: string): void => {
    setQtyDraft(raw);
    const parsedInt = parseSafeBoundedInteger(
      raw,
      VALIDATION_LIMITS.minQuantity,
      VALIDATION_LIMITS.maxQuantity
    );
    if (!parsedInt.ok) {
      setQtyError(parsedInt.reason);
      return;
    }
    const zodCheck = quantityFormSchema.safeParse(parsedInt.value);
    if (!zodCheck.success) {
      setQtyError(zodCheck.error.issues[0]?.message ?? 'Invalid quantity.');
      return;
    }
    setQtyError(null);
    setQuantity(zodCheck.data);
  };

  const handleNotesChange = (value: string): void => {
    const check = designNotesSchema.safeParse(value);
    if (!check.success) {
      setNotesError(check.error.issues[0]?.message ?? 'Notes too long.');
      return;
    }
    setNotesError(null);
    setDesignNotes(value);
  };

  const handleExportJson = (): void => {
    const config = selectSerializableConfiguration(useConfiguratorStore.getState());
    downloadConfigurationJson(config);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const validated = validateConfigurationPayload(parsed);
      if (!validated.data) {
        setImportError(validated.error ?? 'Configuration file is invalid.');
        return;
      }
      loadConfiguration(validated.data);
      setQtyDraft(String(validated.data.quantity));
    } catch {
      setImportError('Could not parse JSON file. Select a valid exported configuration.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Tent Size (switches live GLB model & calibrated UV map) */}
      <fieldset className="border-0 p-0 m-0">
        <legend className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5">
          Canopy size (3D model)
        </legend>
        <div className="grid grid-cols-3 gap-1.5">
          {sizes.map((sizeId) => {
            const v = product.variants[sizeId];
            const active = size === sizeId;
            return (
              <button
                key={sizeId}
                type="button"
                onClick={() => setSize(sizeId)}
                aria-pressed={active}
                className={[
                  'py-2 px-2 rounded-[var(--radius-md)] border text-xs font-semibold cursor-pointer transition-[background-color,border-color,color] duration-150',
                  active
                    ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)] border-[var(--color-accent-primary)]'
                    : 'bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] border-[var(--color-border-default)] hover:bg-[var(--color-bg-muted)]',
                ].join(' ')}
              >
                {v.shortLabel}
              </button>
            );
          })}
        </div>
        <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
          {product.variants[size].dimensionsLabel}
        </p>
      </fieldset>

      {/* Frame Kit */}
      <div>
        <label
          htmlFor="frame-select"
          className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
        >
          Frame &amp; hardware kit
        </label>
        <select
          id="frame-select"
          value={frame}
          onChange={(e) => setFrame(e.target.value as typeof frame)}
          className="w-full h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
        >
          {product.frameOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Side Walls */}
      <div>
        <label
          htmlFor="side-walls-select"
          className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
        >
          Full side walls
        </label>
        <select
          id="side-walls-select"
          value={sideWalls}
          onChange={(e) => setSideWalls(e.target.value as typeof sideWalls)}
          className="w-full h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
        >
          {product.sideWallOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Half Walls (Set of 2) with explicit mutual exclusion guidance */}
      <div>
        <label
          htmlFor="half-walls-select"
          className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
        >
          Half walls (set of 2)
        </label>
        <select
          id="half-walls-select"
          value={halfWalls}
          disabled={!halfWallAllowed}
          onChange={(e) => setHalfWalls(e.target.value as typeof halfWalls)}
          className="w-full h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {product.halfWallOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
        {!halfWallAllowed ? (
          <p className="mt-1 text-[11px] text-[var(--color-warning)] leading-snug">
            Unavailable when 3 full side walls are selected. Switch side walls to None or 1 Back Wall to enable half walls.
          </p>
        ) : null}
      </div>

      {/* Quantity & Rush Production */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor="quantity-input"
            className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
          >
            Quantity (1–100)
          </label>
          <input
            id="quantity-input"
            type="number"
            inputMode="numeric"
            min={VALIDATION_LIMITS.minQuantity}
            max={VALIDATION_LIMITS.maxQuantity}
            value={qtyDraft}
            onChange={(e) => handleQuantityChange(e.target.value)}
            aria-invalid={Boolean(qtyError)}
            aria-describedby={qtyError ? 'qty-error' : undefined}
            className="w-full h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
          />
          <FieldError id="qty-error" message={qtyError} />
        </div>

        <div className="flex flex-col justify-end">
          <button
            type="button"
            onClick={() => setRushProduction(!rushProduction)}
            aria-pressed={rushProduction}
            className={[
              'h-9 px-2.5 rounded-[var(--radius-md)] border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-[background-color,border-color,color] duration-150',
              rushProduction
                ? 'bg-[var(--color-brand-gold)] text-[var(--color-brand-gold-ink)] border-[var(--color-brand-gold)] font-semibold'
                : 'bg-[var(--color-bg-surface)] text-[var(--color-ink-secondary)] border-[var(--color-border-default)] hover:bg-[var(--color-bg-muted)]',
            ].join(' ')}
          >
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>24h Rush</span>
          </button>
        </div>
      </div>

      {/* Production Notes */}
      <div>
        <label
          htmlFor="design-notes-input"
          className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
        >
          Production notes (optional)
        </label>
        <textarea
          id="design-notes-input"
          rows={2}
          value={designNotes}
          onChange={(e) => handleNotesChange(e.target.value)}
          aria-invalid={Boolean(notesError)}
          aria-describedby={notesError ? 'design-notes-error' : undefined}
          placeholder="Pantone matching notes, grommets, or delivery instructions..."
          className="w-full px-2.5 py-2 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] resize-none"
        />
        <FieldError id="design-notes-error" message={notesError} />
      </div>

      {/* Live Itemized Pricing API Breakdown */}
      <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--color-ink-primary)]">
            Live quote breakdown
          </span>
          {pricing.quote ? (
            <span className="text-[11px] text-[var(--color-ink-muted)] font-mono">
              {pricing.quote.quoteId}
            </span>
          ) : null}
        </div>

        {pricing.status === 'error' ? (
          <AlertBanner
            tone="error"
            message={pricing.error ?? 'Failed to fetch live pricing.'}
            actionLabel="Retry"
            onAction={pricing.retry}
          />
        ) : pricing.status === 'loading' && !pricing.quote ? (
          <div className="flex items-center gap-2 py-3 text-xs text-[var(--color-ink-muted)]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            <span>Requesting quote from pricing API...</span>
          </div>
        ) : pricing.quote ? (
          <div className="space-y-1.5 text-xs">
            {pricing.quote.lineItems.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 text-[var(--color-ink-secondary)]"
              >
                <span className="leading-snug">{item.label}</span>
                <span
                  className={[
                    'font-medium shrink-0 tabular-nums',
                    item.category === 'discount'
                      ? 'text-[var(--color-success)]'
                      : 'text-[var(--color-ink-primary)]',
                  ].join(' ')}
                >
                  {item.totalAmount < 0
                    ? `-${formatCurrencyUsd(Math.abs(item.totalAmount))}`
                    : formatCurrencyUsd(item.totalAmount)}
                </span>
              </div>
            ))}
            <div className="pt-2 mt-2 border-t border-[var(--color-border-subtle)] flex items-center justify-between font-semibold text-[var(--color-ink-primary)]">
              <span className="inline-flex items-center gap-1.5">
                Total
                {pricing.isStale ? (
                  <RefreshCw
                    className="w-3 h-3 animate-spin text-[var(--color-ink-muted)]"
                    aria-hidden="true"
                  />
                ) : null}
              </span>
              <span className="tabular-nums text-sm">
                {formatCurrencyUsd(pricing.quote.totalPrice)}
              </span>
            </div>
            <p className="text-[11px] text-[var(--color-ink-muted)]">
              Est. delivery: {pricing.quote.estimatedDeliveryWindow}
            </p>
          </div>
        ) : null}
      </div>

      {/* Structured Data Export / Import */}
      <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-2">
        <span className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          Configuration JSON data
        </span>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportJson}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => jsonInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import JSON</span>
          </Button>
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>
        <FieldError message={importError} />
      </div>
    </div>
  );
}
