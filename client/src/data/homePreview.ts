import type { DemoShareId } from '../../../shared/demoShare';

// The startup hint, thumbnail generator and live slides must reference the same photograph.
export const editorial: Partial<Record<DemoShareId, string>> = {
  'muraka-fashion': 'fashion-muraka-home-v2',
  'women-fashion': 'fashion-mira-no-header-home-v4',
  'nike-sneakers': 'sneaker-no-header-home-v4',
  'apple-store': 'apple-home-real-v5',
  'lumi-studio': 'lumi-home-no-header-v2',
  'flower-store': 'florist-home-no-header-v3',
};

export function editorialSrc(id: DemoShareId) {
  const name = editorial[id];
  return name ? '/home-editorial/mobile/' + name + '.webp' : undefined;
}
