import {
  Palette,
  SlidersHorizontal,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { PricingQueryState } from '@/types/pricing';
import type { ToolTabId } from '@/types/product';
import { BackgroundDrawer } from './BackgroundDrawer';
import { ConfigureDrawer } from './ConfigureDrawer';
import { TextDrawer } from './TextDrawer';
import { UploadsDrawer } from './UploadsDrawer';

const DOCK_ITEMS: readonly {
  readonly id: ToolTabId;
  readonly label: string;
  readonly heading: string;
  readonly Icon: typeof Palette;
}[] = [
  { id: 'configure', label: 'Options', heading: 'Product Configuration', Icon: SlidersHorizontal },
  { id: 'uploads', label: 'Uploads', heading: 'Uploads Configuration', Icon: Upload },
  { id: 'text', label: 'Text', heading: 'Text Configuration', Icon: Type },
  { id: 'background', label: 'Background', heading: 'Background Configuration', Icon: Palette },
];

export interface ToolDockProps {
  readonly pricing: PricingQueryState & { readonly retry: () => void };
}

export function ToolDock({ pricing }: ToolDockProps) {
  const activeTab = useConfiguratorStore((s) => s.activeTab);
  const drawerOpen = useConfiguratorStore((s) => s.drawerOpen);
  const setActiveTab = useConfiguratorStore((s) => s.setActiveTab);
  const setDrawerOpen = useConfiguratorStore((s) => s.setDrawerOpen);

  const activeItem = DOCK_ITEMS.find((item) => item.id === activeTab) ?? DOCK_ITEMS[3]!;

  return (
    <div className="absolute top-3 sm:top-4 left-2.5 sm:left-4 bottom-20 z-20 flex items-start gap-2 sm:gap-2.5 pointer-events-none max-w-[calc(100vw-20px)]">
      {/* Vertical Tool Dock — generously sized so 'Background' never clips */}
      <nav
        aria-label="Customization tools"
        className="pointer-events-auto flex flex-col gap-1 p-1.5 rounded-[var(--radius-xl)] studio-floating bg-[var(--color-bg-surface)] shrink-0"
      >
        {DOCK_ITEMS.map(({ id, label, Icon }) => {
          const isActive = drawerOpen && activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (isActive) {
                  setDrawerOpen(false);
                } else {
                  setActiveTab(id);
                }
              }}
              aria-pressed={isActive}
              className={[
                'min-w-[74px] sm:min-w-[84px] py-2.5 px-2 flex flex-col items-center justify-center gap-1 rounded-[var(--radius-lg)] text-[11px] font-medium whitespace-nowrap cursor-pointer transition-[background-color,color] duration-150',
                isActive
                  ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)]'
                  : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)]',
              ].join(' ')}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Contextual Floating Configuration Card — responsive width on small screens */}
      {drawerOpen ? (
        <section
          aria-label={activeItem.heading}
          className="pointer-events-auto w-[min(316px,calc(100vw-112px))] sm:w-[316px] max-h-full flex flex-col rounded-[var(--radius-xl)] studio-floating bg-[var(--color-bg-surface)] overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border-subtle)]">
            <h2 className="text-xs font-semibold text-[var(--color-ink-primary)] truncate">
              {activeItem.heading}
            </h2>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Collapse panel"
              className="p-1 rounded-[var(--radius-sm)] text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="overflow-y-auto p-4 space-y-4">
            {activeTab === 'configure' ? <ConfigureDrawer pricing={pricing} /> : null}
            {activeTab === 'uploads' ? <UploadsDrawer /> : null}
            {activeTab === 'text' ? <TextDrawer /> : null}
            {activeTab === 'background' ? <BackgroundDrawer /> : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
