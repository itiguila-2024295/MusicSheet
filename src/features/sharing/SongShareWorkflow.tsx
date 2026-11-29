import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useRef, useState } from 'react';
import type { Song } from '@/domain/songs/types';
import { SongSelection } from './SongSelection';
import { SongShareModal } from './SongShareModal';
export function SongShareWorkflow({ onClose }: { onClose: () => void }) {
  const [selected, setSelected] = useState<readonly Song[] | null>(null); const busy = useRef(false);
  return <Modal visible animationType="slide" onRequestClose={() => { if (!busy.current) onClose(); }}>
    {selected ? <SongShareModal embedded songs={selected} onClose={onClose} onBusyChange={(value) => { busy.current = value; }} /> : <SongSelection embedded onClose={onClose} onConfirm={setSelected} />}
  </Modal>;
}
