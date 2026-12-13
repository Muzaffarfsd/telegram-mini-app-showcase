import type { DemoShareId } from '@shared/demoShare';
import type { Scenario } from './homeScenarios';
import { editorialSrc } from '../data/homePreview';
import mocha from '../assets/quick/detail/mocha.webp?no-inline';

// Each preview is a small encode of the exact final image, including the current Sofas screen.
// They ship in the shared gallery chunk. No extra round trip on the first frame or a swipe.
const previews = import.meta.glob<string>('../assets/quick/cards/*.webp', {
  eager: true, import: 'default', query: '?inline',
});

function previewFor(id: DemoShareId | 'mocha', lang: 0 | 1) {
  return (lang && previews['../assets/quick/cards/' + id + '-en.webp'])
    || previews['../assets/quick/cards/' + id + '.webp'];
}

type ArtworkProps = {
  entry: Scenario;
  lang: 0 | 1;
  priority?: boolean;
  small?: boolean;
  compact?: boolean;
  profile?: boolean;
};

export function HomeProjectArt({ entry, lang, priority, small, compact, profile }: ArtworkProps) {
  const file = editorialSrc(entry.id);
  const cover = (lang && entry.coverEn) || entry.cover;
  const furniture = entry.id === 'furniture-studio';

  function image(id: DemoShareId | 'mocha', src: string, width: number, height: number, className?: string) {
    const preview = previewFor(id, lang);
    const url = compact ? preview : src;
    return <img key={compact ? id + ':' + lang : src} alt="" data-layout-transform={className === 'ha-cover' ? '' : undefined} draggable={false} src={url} className={className}
      width={width} height={height} decoding={compact ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : small ? 'low' : 'auto'} loading={small && !compact ? 'lazy' : 'eager'}
      style={compact ? undefined : {
        backgroundImage: 'url("' + preview + '")', backgroundRepeat: 'no-repeat',
        backgroundSize: furniture ? 'cover' : 'contain', backgroundPosition: 'center',
      }}
      onLoad={event => {
        // Clear the underlay once the full transparent artwork is ready.
        if (!compact) event.currentTarget.style.backgroundImage = 'none';
      }}
      onError={event => {
        const node = event.currentTarget;
        if (file && node.getAttribute('src') === file) node.src = cover;
        else if (node.getAttribute('src') !== preview) node.src = preview;
      }} />;
  }

  if (furniture) {
    return <span data-layout-transform="" aria-hidden="true" className="ha-art ha-furniture">
      <span className="ha-device" data-layout-transform="">
        {image(entry.id, cover, 390, 844)}
      </span>
    </span>;
  }

  return <span data-layout-transform="" aria-hidden="true" data-art={entry.id} className={'ha-art ' + (file ? 'ha-editorial' : 'ha-showcase')}>
    {image(entry.id, file || cover, file ? 640 : 612, file ? 960 : 816, 'ha-cover')}
    {entry.id === 'takt-coffee' && !profile && image('mocha', mocha, 640, 988, 'ha-mocha')}
  </span>;
}
