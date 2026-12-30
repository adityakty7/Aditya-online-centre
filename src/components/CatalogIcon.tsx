import { catalogTile } from '../utils/catalogTile';

export function catalogIcon(id: string, size?: number, detail = false) {
  const src = catalogTile(id);
  if (!src) return null;
  return <span aria-hidden="true" className="catalog-icon" style={{width:size}}>
    <img alt="" width="310" height="310" decoding="async"
      loading={detail ? 'eager' : 'lazy'} fetchPriority={detail ? 'high' : 'auto'}
      src={detail ? src : src.replace('.webp', '-small.webp')}/>
  </span>;
}
