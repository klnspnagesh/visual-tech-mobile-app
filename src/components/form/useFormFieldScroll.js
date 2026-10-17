import {createContext, useCallback, useMemo, useRef} from 'react';

const SCROLL_DELAY_MS = 300; // let a closing modal finish first
const SCROLL_SETTLE_MS = 350; // animated scrollTo duration
const SCROLL_TOP_MARGIN = 8;

/**
 * Lets a control inside the form (e.g. FormSelect) ask the form to bring it to
 * the top of the scroll area. Absent outside a form - controls then just open
 * in place.
 *   scrollNodeToTop(node, offset?) => Promise<void>
 */
export const FormScrollContext = createContext(null);

/**
 * Scroll a form to a field by key (e.g. from an error list) or to any node.
 *
 *   const formScroll = useFormFieldScroll();
 *   <FormScrollContext.Provider value={formScroll}>
 *     <ScrollView ref={formScroll.scrollRef}><View ref={formScroll.contentRef}>
 *       <FormField ref={formScroll.registerField('site.email')} ... />
 *     </View></ScrollView>
 *   </FormScrollContext.Provider>
 *   formScroll.scrollToField('site.email');
 */
const useFormFieldScroll = () => {
  const scrollRef = useRef(null);
  const contentRef = useRef(null);
  const fieldRefs = useRef({});
  const callbackCache = useRef({});

  // Stable ref callback per key, so registering never re-renders a field.
  const registerField = useCallback(key => {
    if (!callbackCache.current[key]) {
      callbackCache.current[key] = node => {
        fieldRefs.current[key] = node;
      };
    }
    return callbackCache.current[key];
  }, []);

  // Resolves once the scroll animation has had time to finish, so callers can
  // measure the node in its new position.
  const scrollNodeToTop = useCallback(
    (node, offset = SCROLL_TOP_MARGIN) =>
      new Promise(resolve => {
        if (!node || !contentRef.current || !scrollRef.current) {
          resolve();
          return;
        }
        node.measureLayout(
          contentRef.current,
          (_x, y) => {
            scrollRef.current?.scrollTo({y: Math.max(y - offset, 0), animated: true});
            setTimeout(resolve, SCROLL_SETTLE_MS);
          },
          () => resolve(),
        );
      }),
    [],
  );

  const scrollToField = useCallback(
    key => {
      setTimeout(() => scrollNodeToTop(fieldRefs.current[key]), SCROLL_DELAY_MS);
    },
    [scrollNodeToTop],
  );

  return useMemo(
    () => ({scrollRef, contentRef, registerField, scrollToField, scrollNodeToTop}),
    [registerField, scrollToField, scrollNodeToTop],
  );
};

export default useFormFieldScroll;
