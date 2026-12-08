import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Viewport3D } from '@/components/viewport3d/Viewport3D';
import {
  CUSTOMIZABLE_PANEL_IDS,
  DEFAULT_CANOPY_COLOR,
} from '@/constants/panels';
import { exportAtlasSnapshots } from '@/engine/atlasRenderer';
import { request3DMultiAngleCapture } from '@/engine/snapshotCapture';
import { useIframeSync } from '@/hooks/useIframeSync';
import { usePricingQuote } from '@/hooks/usePricingQuote';
import type { StudioTheme } from '@/hooks/useTheme';
import {
  getDefaultProduct,
  getProductById,
  getProductVariant,
} from '@/products/registry';
import { postToParentHost } from '@/services/iframeBridge';
import { buildShopifyCartRecord } from '@/services/shopifyService';
import { saveConfigurationToStorage } from '@/services/storageService';
import {
  selectSerializableConfiguration,
  useConfiguratorStore,
} from '@/store/configuratorStore';
import type { ShopifyCartItemRecord } from '@/types/shopify';
import { hitTestPanelByUV } from '@/utils/uvGeometry';
import { BottomUtilityBar } from './BottomUtilityBar';
import { Canvas2DEditor } from './Canvas2DEditor';
import { Pip3DPreview } from './Pip3DPreview';
import { SaveExportModal } from './SaveExportModal';
import { ToolDock } from './ToolDock';
import { TopToolbar } from './TopToolbar';

export interface ConfiguratorStudioProps {
  readonly embed: boolean;
  readonly parentOrigin: string | null;
  readonly parentOriginInvalid: boolean;
  readonly theme: StudioTheme;
  readonly onToggleTheme: () => void;
  readonly onOpenStorefrontDemo?: () => void;
}

export function ConfiguratorStudio({
  embed,
  parentOrigin,
  parentOriginInvalid,
  theme,
  onToggleTheme,
  onOpenStorefrontDemo,
}: ConfiguratorStudioProps) {
  const viewMode = useConfiguratorStore((s) => s.viewMode);
  const statusBanner = useConfiguratorStore((s) => s.statusBanner);
  const dismissStatusBanner = useConfiguratorStore((s) => s.dismissStatusBanner);
  const setStatusBanner = useConfiguratorStore((s) => s.setStatusBanner);

  const pricing = usePricingQuote();
  useIframeSync(embed, parentOrigin, parentOriginInvalid, pricing.quote);

  const [isExporting, setIsExporting] = useState(false);
  const [savedRecord, setSavedRecord] = useState<ShopifyCartItemRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Global Undo/Redo shortcut available in BOTH 2D and 3D views
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditing) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          useConfiguratorStore.getState().redo();
        } else {
          useConfiguratorStore.getState().undo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Debounced localStorage draft persistence — only fires when serializable config fields change
  useEffect(() => {
    if (embed) return;
    let prevConfigSignature = '';

    const unsub = useConfiguratorStore.subscribe((state) => {
      const signature = JSON.stringify([
        state.size,
        state.frame,
        state.sideWalls,
        state.halfWalls,
        state.rushProduction,
        state.quantity,
        state.designNotes,
        state.panelColors,
        state.layers,
      ]);
      if (signature === prevConfigSignature) return;
      prevConfigSignature = signature;

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        const config = selectSerializableConfiguration(
          useConfiguratorStore.getState()
        );
        saveConfigurationToStorage(config);
      }, 500);
    });

    return () => {
      unsub();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [embed]);

  const captureCurrentPackage = useCallback(async (): Promise<ShopifyCartItemRecord | null> => {
    if (
      pricing.status !== 'success' ||
      pricing.isStale ||
      !pricing.quote
    ) {
      setStatusBanner(
        pricing.status === 'error'
          ? 'Resolve the pricing error before exporting or adding to cart.'
          : 'Waiting for updated pricing quote to complete...'
      );
      return null;
    }

    const state = useConfiguratorStore.getState();
    const config = selectSerializableConfiguration(state);
    const product = getProductById(config.productId) ?? getDefaultProduct();
    const variant = getProductVariant(product, config.size);

    setIsExporting(true);
    try {
      const [atlasExports, views3d] = await Promise.all([
        exportAtlasSnapshots(variant, config.panelColors, config.layers),
        Promise.resolve(request3DMultiAngleCapture(variant)),
      ]);

      const previews = {
        ...views3d,
        ...atlasExports,
      };

      const record = buildShopifyCartRecord(config, pricing.quote, previews);
      setSavedRecord(record);
      return record;
    } catch {
      setStatusBanner('Could not generate 3D snapshots or artwork proofs. Please try again.');
      return null;
    } finally {
      setIsExporting(false);
    }
  }, [pricing.status, pricing.isStale, pricing.quote, setStatusBanner]);

  const handleDownloadPdf = useCallback(async () => {
    const record = await captureCurrentPackage();
    if (!record) return;
    // Dynamically import jsPDF only on user demand to keep initial studio bundle lean
    const { downloadProductionSummaryPdf } = await import('@/engine/pdfGenerator');
    downloadProductionSummaryPdf({
      configuration: record.configuration,
      quote: record.quote,
      previews: record.previews,
    });
    setStatusBanner(`Downloaded production summary PDF for ${record.designId}.`);
  }, [captureCurrentPackage, setStatusBanner]);

  const handleSaveAndExit = useCallback(async () => {
    const record = await captureCurrentPackage();
    if (!record) return;

    const product =
      getProductById(record.configuration.productId) ?? getDefaultProduct();
    const variant = getProductVariant(product, record.configuration.size);

    // Count panels actually customized via custom color OR containing any visible layer
    const customizedPanels = new Set<string>();
    for (const panelId of CUSTOMIZABLE_PANEL_IDS) {
      if (
        record.configuration.panelColors[panelId].toLowerCase() !==
        DEFAULT_CANOPY_COLOR
      ) {
        customizedPanels.add(panelId);
      }
    }
    for (const layer of record.configuration.layers) {
      if (!layer.visible) continue;
      const hitPanel =
        hitTestPanelByUV(layer.x, layer.y, variant.panels) ?? layer.targetPanel;
      if (hitPanel) customizedPanels.add(hitPanel);
    }

    if (embed) {
      postToParentHost(
        {
          type: 'TENT_SAVE_AND_EXIT',
          designId: record.designId,
          size: record.configuration.size,
          summary: record.variantSummary,
          customizedSidesCount: customizedPanels.size,
          textCount: record.configuration.layers.filter((l) => l.type === 'text').length,
          imageCount: record.configuration.layers.filter((l) => l.type === 'image').length,
          configuration: record.configuration,
          quote: record.quote,
          shopifyPayload: record.ajaxPayload,
          previews: record.previews,
        },
        parentOrigin,
        parentOriginInvalid
      );
      return;
    }

    setModalOpen(true);
  }, [captureCurrentPackage, embed, parentOrigin, parentOriginInvalid]);

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[var(--color-bg-canvas)]">
      <TopToolbar
        embed={embed}
        theme={theme}
        onToggleTheme={onToggleTheme}
        pricing={pricing}
        isExporting={isExporting}
        onDownloadPdf={handleDownloadPdf}
        onSaveAndExit={handleSaveAndExit}
        onOpenStorefrontDemo={onOpenStorefrontDemo}
      />

      <main className="relative flex-1 min-h-0 studio-grid-bg overflow-hidden">
        {statusBanner ? (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,520px)]">
            <AlertBanner
              tone="warning"
              message={statusBanner}
              onDismiss={dismissStatusBanner}
              className="shadow-md"
            />
          </div>
        ) : null}

        <ToolDock pricing={pricing} />

        {viewMode === '2d' ? (
          <>
            <Canvas2DEditor />
            <Pip3DPreview />
            <BottomUtilityBar />
          </>
        ) : (
          <Viewport3D compact={false} registerCapture />
        )}
      </main>

      <SaveExportModal
        open={modalOpen}
        record={savedRecord}
        onClose={() => setModalOpen(false)}
        onDownloadPdf={async () => {
          if (!savedRecord) return;
          const { downloadProductionSummaryPdf } = await import(
            '@/engine/pdfGenerator'
          );
          downloadProductionSummaryPdf({
            configuration: savedRecord.configuration,
            quote: savedRecord.quote,
            previews: savedRecord.previews,
          });
        }}
      />
    </div>
  );
}
