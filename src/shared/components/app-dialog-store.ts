import { create } from 'zustand';

export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}
interface DialogRequest { title: string; message: string | undefined; buttons: readonly DialogButton[] }
interface DialogState {
  queue: readonly DialogRequest[];
  hosts: readonly string[];
}
export const useDialogStore = create<DialogState>(() => ({ queue: [], hosts: [] }));

export const AppAlert = {
  alert(title: string, message?: string, buttons: readonly DialogButton[] = [{ text: 'Entendido' }]) {
    const actions = (buttons.length ? buttons : [{ text: 'Entendido' }]).map((button) =>
      button.text === 'Cancelar' && !button.style ? { ...button, style: 'cancel' as const } : button);
    useDialogStore.setState((state) => ({ queue: [...state.queue, { title, message, buttons: actions }] }));
  },
};

export function chooseDialogButton(request: DialogRequest, button?: DialogButton) {
  if (useDialogStore.getState().queue[0] !== request) return;
  useDialogStore.setState((state) => ({ queue: state.queue.slice(1) }));
  button?.onPress?.();
}

export function registerDialogHost(id: string) {
  useDialogStore.setState((state) => ({ hosts: [...state.hosts, id] }));
  return () => useDialogStore.setState((state) => ({ hosts: state.hosts.filter((host) => host !== id) }));
}
