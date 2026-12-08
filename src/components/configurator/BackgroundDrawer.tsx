import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FieldError } from '@/components/ui/FieldError';
import {
  PANEL_TARGET_OPTIONS,
  resolvePanelsForTarget,
} from '@/constants/panels';
import { BASE_COLOR_SWATCHES } from '@/constants/pantone';
import { pantoneOrHexInputSchema } from '@/schemas/layerForm.schema';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { PanelColorTarget } from '@/types/product';
import {
  findNearestPantone,
  isLightColor,
  resolvePantoneOrHex,
} from '@/utils/color';

export function BackgroundDrawer() {
  const selectedColorTarget = useConfiguratorStore((s) => s.selectedColorTarget);
  const panelColors = useConfiguratorStore((s) => s.panelColors);
  const setSelectedColorTarget = useConfiguratorStore((s) => s.setSelectedColorTarget);
  const applyColorToTarget = useConfiguratorStore((s) => s.applyColorToTarget);

  const [colorQuery, setColorQuery] = useState('');
  const [queryError, setQueryError] = useState<string | null>(null);

  const targetPanels = resolvePanelsForTarget(selectedColorTarget);
  const representativeHex = panelColors[targetPanels[0]!] ?? '#f1b241';
  const matchedPantone = findNearestPantone(representativeHex);

  const handlePantoneSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    const validation = pantoneOrHexInputSchema.safeParse(colorQuery);
    if (!validation.success) {
      setQueryError(validation.error.issues[0]?.message ?? 'Invalid color code.');
      return;
    }
    const resolved = resolvePantoneOrHex(validation.data);
    if (!resolved) {
      setQueryError('Color code could not be resolved.');
      return;
    }
    setQueryError(null);
    applyColorToTarget(resolved.hex);
    setColorQuery('');
  };

  return (
    <div className="space-y-4">
      {/* Select Tent Part to Color */}
      <div>
        <label
          htmlFor="panel-color-target"
          className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
        >
          Select tent part to color
        </label>
        <select
          id="panel-color-target"
          value={selectedColorTarget}
          onChange={(e) =>
            setSelectedColorTarget(e.target.value as PanelColorTarget)
          }
          className="w-full h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
        >
          {PANEL_TARGET_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* 9 Preset Base Swatches (matching reference circular dot grid) */}
      <div>
        <span className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-2">
          Preset canopy swatches
        </span>
        <div className="grid grid-cols-3 gap-2">
          {BASE_COLOR_SWATCHES.map((swatch) => {
            const isSelected =
              representativeHex.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => {
                  setQueryError(null);
                  applyColorToTarget(swatch.hex);
                }}
                aria-pressed={isSelected}
                className={[
                  'flex flex-col items-center gap-1.5 p-2 rounded-[var(--radius-md)] border cursor-pointer transition-[border-color,background-color] duration-150',
                  isSelected
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-bg-subtle)]'
                    : 'border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-subtle)]',
                ].join(' ')}
              >
                <span
                  className="w-7 h-7 rounded-full border border-[var(--color-border-default)] flex items-center justify-center shadow-2xs"
                  style={{ backgroundColor: swatch.hex }}
                >
                  {isSelected ? (
                    <Check
                      className="w-3.5 h-3.5"
                      style={{
                        color: isLightColor(swatch.hex) ? '#18181b' : '#ffffff',
                      }}
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
                <span className="text-[11px] font-medium text-[var(--color-ink-primary)] text-center leading-tight">
                  {swatch.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Color Picker + Matched Pantone Badge */}
      <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-2.5">
        <span className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          Custom color &amp; Pantone match
        </span>

        <div className="flex items-center gap-2.5 p-2.5 rounded-[var(--radius-md)] bg-[var(--color-bg-subtle)] border border-[var(--color-border-subtle)]">
          <input
            type="color"
            aria-label="Pick custom panel color"
            value={representativeHex}
            onChange={(e) => {
              setQueryError(null);
              applyColorToTarget(e.target.value);
            }}
            className="w-9 h-9 p-0.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] cursor-pointer shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[var(--color-ink-primary)] truncate">
              {matchedPantone.name}
            </p>
            <p className="text-[11px] font-mono text-[var(--color-ink-muted)] uppercase">
              {representativeHex}
            </p>
          </div>
        </div>

        <form onSubmit={handlePantoneSubmit} className="space-y-1.5" noValidate>
          <label
            htmlFor="pantone-hex-input"
            className="block text-[11px] text-[var(--color-ink-muted)]"
          >
            Pantone or Hex code (e.g. 185 C, 286 C, #e4002b)
          </label>
          <div className="flex gap-1.5">
            <input
              id="pantone-hex-input"
              type="text"
              value={colorQuery}
              onChange={(e) => {
                setColorQuery(e.target.value);
                if (queryError) setQueryError(null);
              }}
              placeholder="185 C or #e4002b"
              aria-invalid={Boolean(queryError)}
              aria-describedby={queryError ? 'pantone-hex-error' : undefined}
              className="flex-1 h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
            />
            <Button type="submit" variant="primary" size="md">
              Apply
            </Button>
          </div>
          <FieldError id="pantone-hex-error" message={queryError} />
        </form>
      </div>
    </div>
  );
}
