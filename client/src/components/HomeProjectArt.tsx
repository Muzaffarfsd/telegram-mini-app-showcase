import type { DemoShareId } from '@shared/demoShare';
import type { Scenario } from './homeScenarios';

// Larger, front-facing compositions from the existing WEB4TG editorial photography.
const editorial: Partial<Record<DemoShareId, string>> = {
  'muraka-fashion': 'fashion-muraka-home-v2',
  'women-fashion': 'fashion-mira-no-header-home-v4',
  'nike-sneakers': 'sneaker-no-header-home-v4',
  'apple-store': 'apple-home-real-v5',
  'lumi-studio': 'lumi-home-no-header-v2',
  'flower-store': 'florist-home-no-header-v3',
};

export function HomeProjectArt({ entry, lang, priority = false, small = false }: {
  entry: Scenario;
  lang: 0 | 1;
  priority?: boolean;
  small?: boolean;
}) {
  const file = editorial[entry.id];
  const src = file ? '/home-editorial/mobile/' + file + '.webp' : (lang && entry.coverEn) || entry.cover;
  const common = { alt: '', draggable: false, decoding: 'async', loading: small ? 'lazy' : 'eager' } as const;

  // The archived furniture collage uses the old storefront. Frame the current Sofas screen instead.
  if (entry.id === 'furniture-studio') {
    return <span data-layout-transform="" aria-hidden="true" className="ha-art ha-furniture">
      <span className="ha-device" data-layout-transform="">
        <img {...common} src={src} width="390" height="844" fetchPriority={priority ? 'high' : 'auto'} />
      </span>
    </span>;
  }

  return <span data-layout-transform="" aria-hidden="true" data-art={entry.id} className={'ha-art ' + (file ? 'ha-editorial' : 'ha-showcase')}>
    <img {...common} className="ha-cover" data-layout-transform="" src={src}
      width={file ? 640 : 612} height={file ? 960 : 816}
      fetchPriority={priority ? 'high' : small ? 'low' : 'auto'}
      onError={e => {
        if (file && e.currentTarget.getAttribute('src') !== entry.cover) e.currentTarget.src = entry.cover;
      }} />
    {entry.id === 'takt-coffee' &&
      <img {...common} className="ha-mocha" data-layout-transform="" src="/takt-coffee/editorial/cherry-mocha-640.webp" width="640" height="988" />}
  </span>;
}
