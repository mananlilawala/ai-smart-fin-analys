import { useEffect } from 'react';

export interface ShortcutHandlers {
  onOpenSearch?: () => void;
  onToggleSidebar?: () => void;
  onOpenShortcuts?: () => void;
  onToggleTheme?: () => void;
  onEscape?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isInputFocused =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        document.activeElement?.getAttribute('contenteditable') === 'true';

      const isModifier = event.metaKey || event.ctrlKey;

      // 1. Search trigger: Cmd/Ctrl + K OR "/" when not typing in an input
      if ((isModifier && event.key.toLowerCase() === 'k') || (!isInputFocused && event.key === '/')) {
        event.preventDefault();
        handlers.onOpenSearch?.();
        return;
      }

      // 2. Sidebar Toggle: Cmd/Ctrl + B OR "[" when not typing in an input
      if ((isModifier && event.key.toLowerCase() === 'b') || (!isInputFocused && event.key === '[')) {
        event.preventDefault();
        handlers.onToggleSidebar?.();
        return;
      }

      // 3. Shortcuts Help: "?" (Shift + /) when not typing in an input
      if (!isInputFocused && event.key === '?' && !isModifier) {
        event.preventDefault();
        handlers.onOpenShortcuts?.();
        return;
      }

      // 4. Escape key
      if (event.key === 'Escape') {
        handlers.onEscape?.();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}
