import {useCallback, useMemo, useState} from 'react';

/**
 * Items picked in a catalog session, keyed by item id:
 * { [id]: { item, quantity } }. Lives with the catalog screen; the screen
 * hands `selectedItems` back to whoever opened it on save.
 */
const useCatalogSelection = () => {
  const [selection, setSelection] = useState({});

  const add = useCallback(
    item => setSelection(prev => ({...prev, [item.id]: {item, quantity: 1}})),
    [],
  );

  const increment = useCallback(
    item =>
      setSelection(prev => ({
        ...prev,
        [item.id]: {item, quantity: (prev[item.id]?.quantity ?? 0) + 1},
      })),
    [],
  );

  const remove = useCallback(
    item =>
      setSelection(prev => {
        const {[item.id]: _removed, ...rest} = prev;
        return rest;
      }),
    [],
  );

  const selectedItems = useMemo(() => Object.values(selection), [selection]);
  const totalQuantity = useMemo(
    () => selectedItems.reduce((sum, entry) => sum + entry.quantity, 0),
    [selectedItems],
  );
  const quantityOf = useCallback(id => selection[id]?.quantity ?? 0, [selection]);

  return {selectedItems, totalQuantity, quantityOf, add, increment, remove};
};

export default useCatalogSelection;
