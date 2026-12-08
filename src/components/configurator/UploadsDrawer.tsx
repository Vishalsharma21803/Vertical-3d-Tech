import { useRef, useState } from 'react';
import {
  ArrowUpToLine,
  ImagePlus,
  RotateCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FieldError } from '@/components/ui/FieldError';
import {
  CUSTOMIZABLE_PANEL_IDS,
  PANEL_DISPLAY_LABELS,
} from '@/constants/panels';
import { ACCEPTED_IMAGE_EXTENSIONS } from '@/constants/validation';
import { getDefaultProduct, getProductById, getProductVariant } from '@/products/registry';
import { imageUploadSchema } from '@/schemas/layerForm.schema';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { DesignSnapshot } from '@/types/configuration';
import type { PanelId } from '@/types/product';

/** Clean vector sample emblem data URL so reviewers can test logo placement in one click */
const SAMPLE_EMBLEM_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
    <circle cx="120" cy="120" r="108" fill="#18181b" stroke="#ffffff" stroke-width="10"/>
    <path d="M120 42L186 156H54L120 42Z" fill="#f1b241"/>
    <path d="M120 84L154 146H86L120 84Z" fill="#18181b"/>
    <text x="120" y="196" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-weight="700" font-size="24" letter-spacing="4">APEX</text>
  </svg>`
)}`;

export function UploadsDrawer() {
  const productId = useConfiguratorStore((s) => s.productId);
  const size = useConfiguratorStore((s) => s.size);
  const panelColors = useConfiguratorStore((s) => s.panelColors);
  const layers = useConfiguratorStore((s) => s.layers);
  const selectedLayerId = useConfiguratorStore((s) => s.selectedLayerId);
  const activePlacementPanel = useConfiguratorStore((s) => s.activePlacementPanel);

  const setActivePlacementPanel = useConfiguratorStore((s) => s.setActivePlacementPanel);
  const addImageLayer = useConfiguratorStore((s) => s.addImageLayer);
  const selectLayer = useConfiguratorStore((s) => s.selectLayer);
  const updateLayer = useConfiguratorStore((s) => s.updateLayer);
  const commitLayerTransform = useConfiguratorStore((s) => s.commitLayerTransform);
  const bringLayerToFront = useConfiguratorStore((s) => s.bringLayerToFront);
  const deleteLayer = useConfiguratorStore((s) => s.deleteLayer);

  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const opacitySnapshotRef = useRef<DesignSnapshot | null>(null);
  const opacityDirtyRef = useRef(false);

  const imageLayers = layers.filter((l) => l.type === 'image');
  const selectedImage =
    imageLayers.find((l) => l.id === selectedLayerId) ?? null;

  const product = getProductById(productId) ?? getDefaultProduct();
  const variant = getProductVariant(product, size);

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    const validation = imageUploadSchema.safeParse({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!validation.success) {
      setUploadError(
        validation.error.issues[0]?.message ?? 'Invalid artwork file.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) {
        setUploadError('Could not read uploaded image file.');
        return;
      }
      const probe = new Image();
      probe.onload = () => {
        addImageLayer(
          {
            name: file.name,
            src: dataUrl,
            naturalWidth: probe.naturalWidth || 512,
            naturalHeight: probe.naturalHeight || 512,
            mimeType: file.type,
            fileSizeBytes: file.size,
          },
          activePlacementPanel
        );
      };
      probe.onerror = () => {
        setUploadError('Image appears corrupted or unreadable.');
      };
      probe.src = dataUrl;
    };
    reader.onerror = () => {
      setUploadError('Failed to read file from disk.');
    };
    reader.readAsDataURL(file);
  };

  const handleAddSampleLogo = (): void => {
    setUploadError(null);
    addImageLayer(
      {
        name: 'apex-emblem-sample.svg',
        src: SAMPLE_EMBLEM_SVG,
        naturalWidth: 240,
        naturalHeight: 240,
        mimeType: 'image/svg+xml',
        fileSizeBytes: 512,
      },
      activePlacementPanel
    );
  };

  return (
    <div className="space-y-4">
      {/* Placement Target Panel (auto-orients logo upright on chosen tent side) */}
      <div>
        <label
          htmlFor="upload-panel-select"
          className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
        >
          Place artwork on panel
        </label>
        <select
          id="upload-panel-select"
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

      {/* Primary Upload Button matching reference */}
      <div className="space-y-2">
        <Button
          variant="primary"
          size="md"
          fullWidth
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          <span>Add Images</span>
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_EXTENSIONS}
          onChange={handleFileSelected}
          className="hidden"
        />
        <p className="text-[11px] text-center text-[var(--color-ink-muted)]">
          JPG, PNG, SVG, WebP formats · max 10 MB
        </p>
        <FieldError message={uploadError} />

        <Button
          variant="secondary"
          size="sm"
          fullWidth
          onClick={handleAddSampleLogo}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Insert Sample Vector Logo</span>
        </Button>
      </div>

      {/* Selected Image Layer Controls */}
      {selectedImage ? (
        <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--color-ink-primary)] truncate">
              {selectedImage.name}
            </span>
            <span className="text-[11px] text-[var(--color-ink-muted)] shrink-0">
              {Math.round(selectedImage.rotation)}°
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--color-ink-secondary)]">
              <label htmlFor="img-opacity-range">Opacity</label>
              <span className="tabular-nums">
                {Math.round(selectedImage.opacity * 100)}%
              </span>
            </div>
            <input
              id="img-opacity-range"
              type="range"
              min={15}
              max={100}
              value={Math.round(selectedImage.opacity * 100)}
              onPointerDown={() => {
                opacitySnapshotRef.current = {
                  panelColors: { ...panelColors },
                  layers: layers.map((l) => ({ ...l })),
                };
                opacityDirtyRef.current = false;
              }}
              onPointerUp={() => {
                if (opacitySnapshotRef.current && opacityDirtyRef.current) {
                  commitLayerTransform(opacitySnapshotRef.current);
                }
                opacitySnapshotRef.current = null;
                opacityDirtyRef.current = false;
              }}
              onBlur={() => {
                if (opacitySnapshotRef.current && opacityDirtyRef.current) {
                  commitLayerTransform(opacitySnapshotRef.current);
                }
                opacitySnapshotRef.current = null;
                opacityDirtyRef.current = false;
              }}
              onChange={(e) => {
                opacityDirtyRef.current = true;
                updateLayer(
                  selectedImage.id,
                  { opacity: Number(e.target.value) / 100 },
                  false
                );
              }}
              className="w-full accent-[var(--color-accent-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const panelSpec = variant.panels[activePlacementPanel];
                updateLayer(
                  selectedImage.id,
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
              <span>Snap to Panel</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => bringLayerToFront(selectedImage.id)}
            >
              <ArrowUpToLine className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bring Front</span>
            </Button>
          </div>

          <Button
            variant="danger"
            size="sm"
            fullWidth
            onClick={() => deleteLayer(selectedImage.id)}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Delete Layer</span>
          </Button>
        </div>
      ) : null}

      {/* Uploaded Layers List */}
      <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-2">
        <span className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          Uploaded graphics ({imageLayers.length})
        </span>
        {imageLayers.length === 0 ? (
          <p className="text-xs text-[var(--color-ink-muted)] py-2">
            No images added yet. Upload a logo or insert the sample vector badge to preview live on the 3D canopy.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {imageLayers.map((img) => {
              const isSelected = img.id === selectedLayerId;
              return (
                <li key={img.id}>
                  <button
                    type="button"
                    onClick={() => selectLayer(img.id)}
                    className={[
                      'w-full flex items-center gap-2.5 p-2 rounded-[var(--radius-md)] border text-left cursor-pointer transition-[background-color,border-color] duration-150',
                      isSelected
                        ? 'border-[var(--color-selection)] bg-[var(--color-selection-soft)]'
                        : 'border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-subtle)]',
                    ].join(' ')}
                  >
                    <img
                      src={img.src}
                      alt={img.name}
                      className="w-8 h-8 rounded-[var(--radius-sm)] object-contain bg-[var(--color-bg-muted)] p-0.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[var(--color-ink-primary)] truncate">
                        {img.name}
                      </p>
                      <p className="text-[11px] text-[var(--color-ink-muted)]">
                        {img.targetPanel
                          ? PANEL_DISPLAY_LABELS[img.targetPanel]
                          : 'Free placement'}
                      </p>
                    </div>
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
