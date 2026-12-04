import {useMemo} from 'react';
import {useRolePermissionsStore} from '../../store/globalStore';
import Strings from '../../utils/Strings';

// The parts card's elements: which ones show, and in what order. Same rules
// as the web (visual-tech-web src/features/parts_and_labour/parts_card_layout.js).
//
// Every element is a permission node, parts.card.<group>.<key>. The sponsor
// switches elements on/off (is_hidden) and orders them (sort_order) in web
// Settings > Dashboard Setup > Parts Card; both arrive with the permission
// tree from /api/Permissions/effective:
//   - a hidden (or role-denied) element is missing from the tree -> not shown
//   - data.order lists a group's elements in the sponsor's order
// When the tree has no parts.card node at all (not added on that database
// yet) the card shows every element in built-in order, as before.

export const PARTS_CARD_ROOT = 'parts.card';

// Built-in order. `reorderable: false`: the image is always on the left and
// Info is the info icon (part details), so they can only be hidden. The part
// name moves with the header lines, and whichever header element comes first
// is drawn as the card title.
export const PARTS_CARD_GROUPS = [
  {
    key: 'fixed',
    reorderable: false,
    elements: [
      {key: 'image', label: Strings.PARTS_CARD_IMAGE},
      {key: 'info', label: Strings.PARTS_CARD_INFO},
    ],
  },
  {
    key: 'header',
    reorderable: true,
    elements: [
      {key: 'partName', label: Strings.PARTS_CARD_PART_NAME},
      {key: 'manufacturerNumber', label: Strings.PARTS_CARD_MANUFACTURER_NUMBER},
      {key: 'partNumber', label: Strings.PARTS_CARD_PART_NUMBER},
      {key: 'warehouse', label: Strings.PARTS_CARD_WAREHOUSE},
    ],
  },
  {
    key: 'details',
    reorderable: true,
    elements: [
      {key: 'price', label: Strings.PARTS_CARD_PRICE},
      {key: 'stock', label: Strings.PARTS_CARD_STOCK},
      {key: 'status', label: Strings.PARTS_CARD_STATUS},
    ],
  },
];

export const partsCardElementPath = (groupKey, elementKey) =>
  `${PARTS_CARD_ROOT}.${groupKey}.${elementKey}`;

// Built-in name of an element by key, and its node path, for nt() lookups.
export const PARTS_CARD_ELEMENTS = Object.fromEntries(
  PARTS_CARD_GROUPS.flatMap(g =>
    g.elements.map(e => [e.key, {...e, path: partsCardElementPath(g.key, e.key)}]),
  ),
);

// Keys of a group in the given order; keys it doesn't name keep their
// built-in place after it.
export const sortGroupKeys = (group, orderedKeys) => {
  const builtIn = group.elements.map(e => e.key);
  if (!Array.isArray(orderedKeys) || orderedKeys.length === 0) return builtIn;
  const rank = key => {
    const i = orderedKeys.indexOf(key);
    return i >= 0 ? i : orderedKeys.length + builtIn.indexOf(key);
  };
  return [...builtIn].sort((a, b) => rank(a) - rank(b));
};

/**
 * { configured, show: { <key>: bool }, header: [keys], details: [keys] }
 * header/details hold only the shown elements, in order.
 */
export const resolvePartsCardLayout = (permissions, order) => {
  const card = permissions?.parts?.card;
  const configured = card !== undefined && card !== null;
  const show = {};
  const lists = {};
  PARTS_CARD_GROUPS.forEach(group => {
    const keys = sortGroupKeys(group, order?.[`${PARTS_CARD_ROOT}.${group.key}`]);
    keys.forEach(key => {
      show[key] = !configured || (typeof card === 'object' && !!card?.[group.key]?.[key]);
    });
    lists[group.key] = keys.filter(key => show[key]);
  });
  return {configured, show, header: lists.header, details: lists.details};
};

// const layout = usePartsCardLayout();
export const usePartsCardLayout = () => {
  const permissions = useRolePermissionsStore(state => state.rolePermissions);
  const order = useRolePermissionsStore(state => state.permissionOrder);
  return useMemo(() => resolvePartsCardLayout(permissions, order), [permissions, order]);
};
