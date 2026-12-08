import { ConfiguratorStudio } from '@/components/configurator/ConfiguratorStudio';
import { ShopifyStorefrontDemo } from '@/components/shopify/ShopifyStorefrontDemo';
import { useTheme } from '@/hooks/useTheme';
import { useUrlSync } from '@/hooks/useUrlSync';
import { useConfiguratorStore } from '@/store/configuratorStore';

export function App() {
  const { urlState, navigate } = useUrlSync();
  const { theme, toggleTheme } = useTheme();
  const setViewMode = useConfiguratorStore((s) => s.setViewMode);

  if (urlState.route === 'shopify-demo' && !urlState.embed) {
    return (
      <ShopifyStorefrontDemo
        theme={theme}
        onToggleTheme={toggleTheme}
        onBackToStudio={() => {
          setViewMode('3d');
          navigate('configurator');
        }}
      />
    );
  }

  return (
    <ConfiguratorStudio
      embed={urlState.embed}
      parentOrigin={urlState.parentOrigin}
      parentOriginInvalid={urlState.parentOriginInvalid}
      theme={theme}
      onToggleTheme={toggleTheme}
      onOpenStorefrontDemo={() => navigate('shopify-demo')}
    />
  );
}

export default App;
