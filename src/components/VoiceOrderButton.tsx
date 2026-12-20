import { Mic } from 'lucide-react';

export function VoiceOrderButton({ open }: { open: () => void }) {
  return (
    <button className="vo-launch" type="button" aria-haspopup="dialog" onClick={open}>
      <Mic size={20} aria-hidden="true" />
      <span>
        <span lang="hi">बोलकर ऑर्डर करें</span> · <span lang="en">Bolkar Order Karo</span>
      </span>
      <span className="vo-eq" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
