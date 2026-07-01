import { useEffect } from "react";

export function useKeyboardShortcut(
  keys: string[],
  callback: (e: KeyboardEvent) => void,
  disabled: boolean = false
) {
  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Check modifiers
      const hasCtrl = keys.includes("ctrl") || keys.includes("meta");
      const hasShift = keys.includes("shift");
      const hasAlt = keys.includes("alt");

      const ctrlPressed = event.ctrlKey || event.metaKey;
      const shiftPressed = event.shiftKey;
      const altPressed = event.altKey;

      if (hasCtrl !== ctrlPressed) return;
      if (hasShift !== shiftPressed) return;
      if (hasAlt !== altPressed) return;

      // Find the main non-modifier key
      const mainKey = keys.find(
        (k) => k !== "ctrl" && k !== "meta" && k !== "shift" && k !== "alt"
      );

      if (mainKey && event.key.toLowerCase() === mainKey.toLowerCase()) {
        event.preventDefault();
        callback(event);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [keys, callback, disabled]);
}
