import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpToLine,
  Bold,
  Italic,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FieldError } from '@/components/ui/FieldError';
import { STUDIO_FONTS } from '@/constants/fonts';
import {
  CUSTOMIZABLE_PANEL_IDS,
  PANEL_DISPLAY_LABELS,
} from '@/constants/panels';
import { VALIDATION_LIMITS } from '@/constants/validation';
import { getDefaultProduct, getProductById, getProductVariant } from '@/products/registry';
import { hexColorSchema, textLayerFormSchema } from '@/schemas/layerForm.schema';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { DesignSnapshot } from '@/types/configuration';
import type { PanelId } from '@/types/product';

export function TextDrawer() {
  const productId = useConfiguratorStore((s) => s.productId);
  const size = useConfiguratorStore((s) => s.size);
  const panelColors = useConfiguratorStore((s) => s.panelColors);
  const layers = useConfiguratorStore((s) => s.layers);
  const selectedLayerId = useConfiguratorStore((s) => s.selectedLayerId);
  const activePlacementPanel = useConfiguratorStore((s) => s.activePlacementPanel);

  const setActivePlacementPanel = useConfiguratorStore((s) => s.setActivePlacementPanel);
  const addTextLayer = useConfiguratorStore((s) => s.addTextLayer);
  const selectLayer = useConfiguratorStore((s) => s.selectLayer);
  const updateLayer = useConfiguratorStore((s) => s.updateLayer);
  const commitLayerTransform = useConfiguratorStore((s) => s.commitLayerTransform);
  const bringLayerToFront = useConfiguratorStore((s) => s.bringLayerToFront);
  const deleteLayer = useConfiguratorStore((s) => s.deleteLayer);

  const textLayers = layers.filter((l) => l.type === 'text');
  const selectedText =
    textLayers.find((l) => l.id === selectedLayerId) ?? null;

  const [textDraft, setTextDraft] = useState(selectedText?.text ?? '');
  const [textError, setTextError] = useState<string | null>(null);
  const [hexDraft, setHexDraft] = useState(selectedText?.color ?? '#18181b');
  const [hexError, setHexError] = useState<string | null>(null);
  const preEditSnapshotRef = useRef<DesignSnapshot | null>(null);
  const editDirtyRef = useRef(false);

  useEffect(() => {
    if (selectedText) {
      setTextDraft(selectedText.text);
      setHexDraft(selectedText.color);
      setTextError(null);
      setHexError(null);
    }
  }, [selectedText?.id, selectedText?.text, selectedText?.color]);

  const product = getProductById(productId) ?? getDefaultProduct();
  const variant = getProductVariant(product, size);

  const capturePreEditSnapshot = (): void => {
    if (!preEditSnapshotRef.current) {
      preEditSnapshotRef.current = {
        panelColors: { ...panelColors },
        layers: layers.map((l) => ({ ...l })),
      };
      editDirtyRef.current = false;
    }
  };

  const flushEditHistory = (): void => {
    if (preEditSnapshotRef.current && editDirtyRef.current) {
      commitLayerTransform(preEditSnapshotRef.current);
    }
    preEditSnapshotRef.current = null;
    editDirtyRef.current = false;
  };

  const handleTextChange = (val: string): void => {
    setTextDraft(val);
    if (!selectedText) return;
    const result = textLayerFormSchema.shape.text.safeParse(val);
    if (!result.success) {
      setTextError(result.error.issues[0]?.message ?? 'Invalid text.');
      return;
    }
    setTextError(null);
    editDirtyRef.current = true;
    updateLayer(selectedText.id, { text: val }, false);
  };

  const handleHexChange = (val: string): void => {
    setHexDraft(val);
    if (!selectedText) return;
    const parsed = hexColorSchema.safeParse(val);
    if (!parsed.success) {
      setHexError(parsed.error.issues[0]?.message ?? 'Invalid hex color.');
      return;
    }
    setHexError(null);
    updateLayer(selectedText.id, { color: parsed.data }, true);
  };

  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor="text-panel-select"
          className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
        >
          Place text on panel
        </label>
        <select
          id="text-panel-select"
          value={activePlacementPanel}
          onChange={(e) =>
            setActivePlacementPanel(
              e.target.value as Exclude<PanelId, 'center_cap'>
            )
          }
          className="w-full h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
        >
          {CUSTOMIZABLE_PANEL_IDS.map((panelId) => (
            <option key={panelId} value={panelId}>
              {PANEL_DISPLAY_LABELS[panelId]}
            </option>
          ))}
        </select>
      </div>

      <Button
        variant="primary"
        size="md"
        fullWidth
        onClick={() => addTextLayer(activePlacementPanel)}
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        <span>Add New Text</span>
      </Button>

      {/* Text Editing Controls matching reference */}
      {selectedText ? (
        <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-3">
          <div>
            <label
              htmlFor="text-value-input"
              className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1"
            >
              Text value
            </label>
            <input
              id="text-value-input"
              type="text"
              maxLength={VALIDATION_LIMITS.maxTextLength + 5}
              value={textDraft}
              onFocus={capturePreEditSnapshot}
              onBlur={flushEditHistory}
              onChange={(e) => handleTextChange(e.target.value)}
              aria-invalid={Boolean(textError)}
              aria-describedby={textError ? 'text-value-error' : undefined}
              className="w-full h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
            />
            <FieldError id="text-value-error" message={textError} />
          </div>

          <div>
            <label
              htmlFor="font-family-select"
              className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1"
            >
              Font family
            </label>
            <select
              id="font-family-select"
              value={selectedText.fontFamily}
              onChange={(e) =>
                updateLayer(selectedText.id, { fontFamily: e.target.value }, true)
              }
              className="w-full h-9 px-2.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
            >
              {STUDIO_FONTS.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-[var(--color-ink-secondary)] mb-1">
              <label htmlFor="font-size-slider">Font size</label>
              <span className="font-mono text-[11px] text-[var(--color-ink-primary)]">
                {selectedText.fontSize}px
              </span>
            </div>
            <input
              id="font-size-slider"
              type="range"
              min={VALIDATION_LIMITS.minFontSize}
              max={VALIDATION_LIMITS.maxFontSize}
              value={selectedText.fontSize}
              onPointerDown={capturePreEditSnapshot}
              onPointerUp={flushEditHistory}
              onBlur={flushEditHistory}
              onChange={(e) => {
                editDirtyRef.current = true;
                updateLayer(
                  selectedText.id,
                  { fontSize: Number(e.target.value) },
                  false
                );
              }}
              className="w-full accent-[var(--color-accent-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="text-color-hex"
              className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1"
            >
              Text color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Pick text color"
                value={selectedText.color}
                onChange={(e) => {
                  setHexDraft(e.target.value);
                  setHexError(null);
                  updateLayer(selectedText.id, { color: e.target.value }, true);
                }}
                className="w-9 h-9 p-0.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] cursor-pointer shrink-0"
              />
              <input
                id="text-color-hex"
                type="text"
                value={hexDraft}
                onChange={(e) => handleHexChange(e.target.value)}
                aria-invalid={Boolean(hexError)}
                aria-describedby={hexError ? 'text-hex-error' : undefined}
                className="flex-1 h-9 px-2.5 text-xs font-mono uppercase rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)]"
              />
            </div>
            <FieldError id="text-hex-error" message={hexError} />
          </div>

          {/* Formatting & Layer Actions */}
          <div className="grid grid-cols-2 gap-1.5">
            <Button
              variant={selectedText.bold ? 'primary' : 'secondary'}
              size="sm"
              ariaPressed={selectedText.bold}
              onClick={() =>
                updateLayer(selectedText.id, { bold: !selectedText.bold }, true)
              }
            >
              <Bold className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bold</span>
            </Button>
            <Button
              variant={selectedText.italic ? 'primary' : 'secondary'}
              size="sm"
              ariaPressed={selectedText.italic}
              onClick={() =>
                updateLayer(
                  selectedText.id,
                  { italic: !selectedText.italic },
                  true
                )
              }
            >
              <Italic className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Italic</span>
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const panelSpec = variant.panels[activePlacementPanel];
                updateLayer(
                  selectedText.id,
                  {
                    x: panelSpec.placementAnchor.u,
                    y: panelSpec.placementAnchor.v,
                    rotation: panelSpec.uprightRotationDeg,
                    targetPanel: activePlacementPanel,
                  },
                  true
                );
              }}
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Snap Panel</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => bringLayerToFront(selectedText.id)}
            >
              <ArrowUpToLine className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bring Front</span>
            </Button>
          </div>

          <Button
            variant="danger"
            size="sm"
            fullWidth
            onClick={() => deleteLayer(selectedText.id)}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Delete Layer</span>
          </Button>
        </div>
      ) : null}

      {/* Text Layer List */}
      <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-2">
        <span className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          Text layers ({textLayers.length})
        </span>
        {textLayers.length === 0 ? (
          <p className="text-xs text-[var(--color-ink-muted)] py-1">
            Click Add New Text to place branded typography on any peak or valance.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {textLayers.map((layer) => {
              const active = layer.id === selectedLayerId;
              return (
                <li key={layer.id}>
                  <button
                    type="button"
                    onClick={() => selectLayer(layer.id)}
                    className={[
                      'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[var(--radius-md)] border text-left cursor-pointer transition-[background-color,border-color] duration-150',
                      active
                        ? 'border-[var(--color-selection)] bg-[var(--color-selection-soft)]'
                        : 'border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-subtle)]',
                    ].join(' ')}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[var(--color-ink-primary)] truncate">
                        {layer.text}
                      </p>
                      <p className="text-[11px] text-[var(--color-ink-muted)]">
                        {layer.fontFamily} · {layer.fontSize}px
                      </p>
                    </div>
                    <span
                      className="w-4 h-4 rounded-full border border-[var(--color-border-default)] shrink-0"
                      style={{ backgroundColor: layer.color }}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
