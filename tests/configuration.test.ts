import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CANOPY_COLOR } from '@/constants/panels';
import { configurationStateSchema } from '@/schemas/configuration.schema';
import {
  selectSerializableConfiguration,
  useConfiguratorStore,
} from '@/store/configuratorStore';

describe('useConfiguratorStore & structured configuration state', () => {
  beforeEach(() => {
    useConfiguratorStore.getState().resetDesign();
    useConfiguratorStore.setState({
      size: '6.5x6.5',
      frame: 'standard_frame',
      sideWalls: 'none',
      halfWalls: 'none',
      quantity: 1,
      past: [],
      future: [],
      statusBanner: null,
    });
  });

  it('applies independent panel colors and supports undo/redo cleanly', () => {
    const store = useConfiguratorStore.getState();
    store.applyColorToTarget('#1d4ed8', 'front_peak');
    store.applyColorToTarget('#dc2626', 'front_valance');

    expect(useConfiguratorStore.getState().panelColors.front_peak).toBe('#1d4ed8');
    expect(useConfiguratorStore.getState().panelColors.front_valance).toBe('#dc2626');
    expect(useConfiguratorStore.getState().panelColors.back_peak).toBe(
      DEFAULT_CANOPY_COLOR
    );

    useConfiguratorStore.getState().undo();
    expect(useConfiguratorStore.getState().panelColors.front_valance).toBe(
      DEFAULT_CANOPY_COLOR
    );

    useConfiguratorStore.getState().redo();
    expect(useConfiguratorStore.getState().panelColors.front_valance).toBe('#dc2626');
  });

  it('clears halfWalls automatically when switching sideWalls to 3 full walls', () => {
    useConfiguratorStore.getState().setHalfWalls('set2_single');
    expect(useConfiguratorStore.getState().halfWalls).toBe('set2_single');

    useConfiguratorStore.getState().setSideWalls('3_double');
    expect(useConfiguratorStore.getState().sideWalls).toBe('3_double');
    expect(useConfiguratorStore.getState().halfWalls).toBe('none');
    expect(useConfiguratorStore.getState().statusBanner).toContain('Half walls');
  });

  it('produces valid Zod-compliant structured configuration JSON and resizes text box on edit', () => {
    const id = useConfiguratorStore.getState().addTextLayer('front_peak');
    expect(id).not.toBeNull();

    const before = useConfiguratorStore.getState().layers.find((l) => l.id === id);
    useConfiguratorStore.getState().updateLayer(id!, {
      text: 'MUCH LONGER COMPANY BANNER HEADLINE',
      fontSize: 64,
    });
    const after = useConfiguratorStore.getState().layers.find((l) => l.id === id);
    expect(after!.width).toBeGreaterThan(before!.width);

    const serialized = selectSerializableConfiguration(
      useConfiguratorStore.getState()
    );
    const parsed = configurationStateSchema.safeParse(serialized);
    expect(parsed.success).toBe(true);
  });
});
