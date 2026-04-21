import { useRef } from 'react';

/**
 * Attach to any input container to trigger keyboard-aware scrolling.
 *
 * Usage (child component level):
 *   const { containerRef, handleFocus } = useInputFocusScroll(onInputFocus);
 *
 *   <View ref={containerRef} onTouchStart={handleFocus}>
 *     <TextInput onFocus={handleFocus} ... />
 *   </View>
 *
 * Pass handleFocus to both onTouchStart (fires even if already focused)
 * and onFocus (fires on first focus). The built-in debounce prevents double-scroll.
 */
const useInputFocusScroll = (onInputFocus) => {
  const containerRef = useRef(null);
  const timerRef = useRef(null);

  const handleFocus = () => {
    if (!onInputFocus) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      containerRef.current?.measureInWindow((x, y, width, height) => {
        onInputFocus(y, height);
      });
    }, 300);
  };

  return { containerRef, handleFocus };
};

export default useInputFocusScroll;
