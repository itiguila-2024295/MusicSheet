import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppAlert, chooseDialogButton, registerDialogHost, useDialogStore } from './app-dialog-store';

beforeEach(() => useDialogStore.setState({ queue: [], hosts: [] }));

describe('app dialogs', () => {
  it('queues follow-up messages and executes a confirmed action only once', () => {
    const action = vi.fn(() => AppAlert.alert('Guardado'));
    const button = { text: 'Guardar', onPress: action };
    AppAlert.alert('Confirmar', '', [button]);
    const request = useDialogStore.getState().queue[0]!;
    chooseDialogButton(request, button);
    chooseDialogButton(request, button);
    expect(action).toHaveBeenCalledTimes(1);
    expect(useDialogStore.getState().queue.map((item) => item.title)).toEqual(['Guardado']);
  });

  it('dismisses without running the destructive action', () => {
    const remove = vi.fn();
    AppAlert.alert('Eliminar', '', [{ text: 'Eliminar', style: 'destructive', onPress: remove }]);
    chooseDialogButton(useDialogStore.getState().queue[0]!);
    expect(remove).not.toHaveBeenCalled();
    expect(useDialogStore.getState().queue).toEqual([]);
  });

  it('restores the host under a dismissed native modal', () => {
    const removeFirst = registerDialogHost('share');
    const removeSecond = registerDialogHost('review');
    expect(useDialogStore.getState().hosts.at(-1)).toBe('review');
    removeSecond();
    expect(useDialogStore.getState().hosts.at(-1)).toBe('share');
    removeFirst();
    expect(useDialogStore.getState().hosts).toEqual([]);
  });
});
