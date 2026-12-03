import { useEffect, useRef } from 'react';

export function useDialogFocus(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = ref.current;
    if (!panel) return;
    const selector = 'button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]';
    const visibleControls = () => [...panel.querySelectorAll<HTMLElement>(selector)]
      .filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);
    const frame = requestAnimationFrame(() => {
      const controls = visibleControls();
      const preferred = controls.find(element => element.hasAttribute('data-dialog-initial-focus'));
      const input = controls.find(element => element.matches('input:not([type="file"]), select, textarea'));
      (preferred ?? input ?? controls[0] ?? panel).focus();
    });
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const controls = visibleControls();
      const first = controls[0], last = controls[controls.length - 1];
      if (!first) {
        event.preventDefault(); panel.focus();
      } else if (!controls.includes(document.activeElement as HTMLElement)) {
        event.preventDefault(); (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
    };
    panel.addEventListener('keydown', trap);
    return () => {
      cancelAnimationFrame(frame);
      panel.removeEventListener('keydown', trap);
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);
  return ref;
}
