import React from 'react';
import { ArrowUp, ArrowDown, GripVertical } from 'lucide-react';
import { orderCatalogServices } from '../utils/catalogArtwork';
import type { DigitalService } from '../types';

export function CatalogSequence({
  services,
  save,
  en,
}: {
  services: DigitalService[];
  save: (ids: string[]) => Promise<void>;
  en: boolean;
}) {
  const [ids, change] = React.useState<string[]>();
  const [busy, set] = React.useState(false),
    [message, say] = React.useState('');
  const rows = orderCatalogServices(services);
  const order = ids || rows.map((x) => x.id);
  const stale = order.length !== rows.length || rows.some((x) => !order.includes(x.id));
  function move(index: number, to: number) {
    if (busy || index === to || index < 0 || to < 0 || to >= order.length) return;
    const next = order.slice();
    next.splice(to, 0, ...next.splice(index, 1));
    change(next);
    say('');
  }
  return (
    <details className="desk-history">
      <summary>{en ? 'Arrange service cards' : 'सेवा कार्ड का क्रम'}</summary>
      <p>
        {en
          ? 'Drag or tap arrows to change priority within catalogue groups. Search relevance still comes first.'
          : 'कार्ड खींचें या तीर से क्रम बदलें। खोज में सटीक मिलान पहले दिखेगा।'}
      </p>
      <div className="sequence">
        {order.map((id, i) => (
          <div
            key={id}
            draggable={!busy}
            onDragStart={(e) => e.dataTransfer.setData('text/plain', id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              move(order.indexOf(e.dataTransfer.getData('text/plain')), i);
            }}
          >
            <GripVertical size={15} />
            <b>{i + 1}</b>
            <span>{rows.find((x) => x.id === id)?.[en ? 'titleEn' : 'titleHi'] || id}</span>
            <button aria-label={'Move up ' + id} disabled={!i || busy} onClick={() => move(i, i - 1)}>
              <ArrowUp size={16} />
            </button>
            <button
              aria-label={'Move down ' + id}
              disabled={i === order.length - 1 || busy}
              onClick={() => move(i, i + 1)}
            >
              <ArrowDown size={16} />
            </button>
          </div>
        ))}
      </div>
      <div className="desk-bulk">
        <button
          disabled={!ids || stale || busy}
          onClick={async () => {
            if (!confirm(en ? 'Publish this order?' : 'यह क्रम प्रकाशित करें?')) return;
            set(true);
            try {
              await save(order);
              change(undefined);
              say('Saved');
            } catch {
              say('Not saved. Refresh and check services.');
            } finally {
              set(false);
            }
          }}
        >
          {en ? 'Publish order' : 'क्रम सेव करें'}
        </button>
        <button
          disabled={busy}
          onClick={() => {
            change(undefined);
            say('');
          }}
        >
          Reset
        </button>
        <p role="status">{stale ? 'Catalogue changed. Reset first.' : message}</p>
      </div>
    </details>
  );
}
