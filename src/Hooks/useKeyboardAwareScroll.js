import { useRef, useState, useEffect } from 'react';
import { Keyboard, Dimensions } from 'react-native';

/**
 * Attach to a ScrollView to automatically scroll focused inputs above the keyboard.
 *
 * Usage (screen level):
 *   const { scrollRef, keyboardPadding, onInputFocus, onScrollUpdate } = useKeyboardAwareScroll();
 *
 *   <ScrollView
 *     ref={scrollRef}
 *     onScroll={onScrollUpdate}
 *     scrollEventThrottle={16}
 *     contentContainerStyle={{ flexGrow: 1, paddingBottom: keyboardPadding }}
 *   >
 *     <ChildInput onInputFocus={onInputFocus} />
 *   </ScrollView>
 */
const useKeyboardAwareScroll = () => {
  const scrollRef = useRef(null);
  const keyboardHeightRef = useRef(0);
  const currentScrollY = useRef(0);
  const pendingInputRef = useRef(null);
  const [keyboardPadding, setKeyboardPadding] = useState(0);

  const scrollToInput = (inputY, inputHeight = 50, keyboardHeight) => {
    if (!scrollRef.current) return;
    const kbHeight = keyboardHeight ?? keyboardHeightRef.current;
    if (!kbHeight) return;

    const screenHeight = Dimensions.get('window').height;
    const keyboardTop = screenHeight - kbHeight;
    const inputBottom = inputY + inputHeight;

    if (inputBottom > keyboardTop - 60) {
      const delta = inputBottom - keyboardTop + 80;
      scrollRef.current.scrollTo({
        y: currentScrollY.current + delta,
        animated: true,
      });
    }
  };

  const onInputFocus = (inputY, inputHeight = 50) => {
    if (keyboardHeightRef.current > 0) {
      scrollToInput(inputY, inputHeight);
    } else {
      pendingInputRef.current = { y: inputY, height: inputHeight };
    }
  };

  const onScrollUpdate = (e) => {
    currentScrollY.current = e.nativeEvent.contentOffset.y;
  };

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      keyboardHeightRef.current = e.endCoordinates.height;
      setKeyboardPadding(e.endCoordinates.height);
      if (pendingInputRef.current) {
        const { y, height } = pendingInputRef.current;
        pendingInputRef.current = null;
        scrollToInput(y, height, e.endCoordinates.height);
      }
    });

    const hide = Keyboard.addListener('keyboardDidHide', () => {
      keyboardHeightRef.current = 0;
      pendingInputRef.current = null;
      setKeyboardPadding(0);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return { scrollRef, keyboardPadding, onInputFocus, onScrollUpdate };
};

export default useKeyboardAwareScroll;
