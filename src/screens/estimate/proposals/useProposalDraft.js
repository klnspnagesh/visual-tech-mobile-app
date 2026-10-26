import {useCallback, useMemo, useReducer} from 'react';
import {PROPOSAL_ITEM_TYPE} from './proposalItemTypes';

/**
 * Editable copy of an estimate's proposal sections while Edit Sections is
 * open. Shape:
 *   { acceptInFull, selectedKey, isDirty,
 *     sections: [{ key, proposalId?, grossAmount?, name, isOptional, isCustomerVisible?,
 *                  lineItems: [{ key, type, catalogId, name, unitPrice, quantity,
 *                                description?, partNumber?, mfrPartNumber? }] }] }
 * Keys are local until the section is saved; then they come from proposal_id.
 */
let localKeySeed = 0;
export const createLocalKey = () => `local-${Date.now().toString(36)}-${(localKeySeed++).toString(36)}`;

/** Name a new proposal starts with (and shows when its name is cleared). */
export const DEFAULT_SECTION_NAME = 'New';

export const createSection = (name = DEFAULT_SECTION_NAME) => ({key: createLocalKey(), name, isOptional: false, lineItems: []});

const ACTION = {
  ADD_SECTION: 'ADD_SECTION',
  SELECT_SECTION: 'SELECT_SECTION',
  RENAME_SECTION: 'RENAME_SECTION',
  REMOVE_SECTION: 'REMOVE_SECTION',
  TOGGLE_OPTIONAL: 'TOGGLE_OPTIONAL',
  TOGGLE_CUSTOMER_VIEW: 'TOGGLE_CUSTOMER_VIEW',
  SET_ACCEPT_IN_FULL: 'SET_ACCEPT_IN_FULL',
  ADD_LINE_ITEMS: 'ADD_LINE_ITEMS',
  UPDATE_LINE_ITEM: 'UPDATE_LINE_ITEM',
  REMOVE_LINE_ITEM: 'REMOVE_LINE_ITEM',
  APPLY_SAVED_SECTION: 'APPLY_SAVED_SECTION',
};

const updateSection = (state, sectionKey, update) => ({
  ...state,
  isDirty: true,
  sections: state.sections.map(section => (section.key === sectionKey ? update(section) : section)),
});

const reducer = (state, action) => {
  switch (action.type) {
    case ACTION.ADD_SECTION: {
      const section = createSection(action.name);
      return {...state, isDirty: true, sections: [...state.sections, section], selectedKey: section.key};
    }
    case ACTION.SELECT_SECTION:
      return {...state, selectedKey: action.sectionKey};
    case ACTION.RENAME_SECTION:
      return updateSection(state, action.sectionKey, section => ({...section, name: action.name}));
    case ACTION.REMOVE_SECTION: {
      const sections = state.sections.filter(section => section.key !== action.sectionKey);
      const selectedKey =
        state.selectedKey === action.sectionKey ? sections[0]?.key ?? null : state.selectedKey;
      return {...state, isDirty: true, sections, selectedKey};
    }
    case ACTION.TOGGLE_OPTIONAL:
      return updateSection(state, action.sectionKey, section => ({
        ...section,
        isOptional: !section.isOptional,
      }));
    // Sections are shown to the customer unless turned off.
    case ACTION.TOGGLE_CUSTOMER_VIEW:
      return updateSection(state, action.sectionKey, section => ({
        ...section,
        isCustomerVisible: section.isCustomerVisible === false,
      }));
    case ACTION.SET_ACCEPT_IN_FULL:
      return {...state, isDirty: true, acceptInFull: action.value};
    case ACTION.ADD_LINE_ITEMS:
      return updateSection(state, action.sectionKey, section => {
        const lineItems = [...section.lineItems];
        action.lineItems.forEach(incoming => {
          // Picking the same catalog item again adds to its quantity.
          const existingIndex =
            incoming.catalogId != null
              ? lineItems.findIndex(
                  line => line.type === incoming.type && line.catalogId === incoming.catalogId,
                )
              : -1;
          if (existingIndex === -1) {
            lineItems.push({key: createLocalKey(), ...incoming});
          } else {
            const existing = lineItems[existingIndex];
            lineItems[existingIndex] = {...existing, quantity: existing.quantity + incoming.quantity};
          }
        });
        return {...section, lineItems};
      });
    case ACTION.UPDATE_LINE_ITEM:
      return updateSection(state, action.sectionKey, section => ({
        ...section,
        lineItems: section.lineItems.map(line =>
          line.key === action.lineItemKey ? {...line, ...action.changes} : line,
        ),
      }));
    case ACTION.REMOVE_LINE_ITEM:
      return updateSection(state, action.sectionKey, section => ({
        ...section,
        lineItems: section.lineItems.filter(line => line.key !== action.lineItemKey),
      }));
    // A section the server saved replaces its draft copy (new id / key), without
    // counting as an edit.
    case ACTION.APPLY_SAVED_SECTION:
      return {
        ...state,
        sections: state.sections.map(section =>
          section.key === action.sectionKey ? action.section : section,
        ),
        selectedKey: state.selectedKey === action.sectionKey ? action.section.key : state.selectedKey,
      };
    default:
      return state;
  }
};

const initDraft = ({sections = [], acceptInFull = true, selectedKey, addNewSection}) => {
  const base = {acceptInFull, sections, selectedKey: selectedKey ?? sections[0]?.key ?? null, isDirty: false};
  // The empty section create mode opens on is not a change by itself.
  return addNewSection ? {...reducer(base, {type: ACTION.ADD_SECTION}), isDirty: false} : base;
};

/**
 * initial: { sections, acceptInFull, selectedKey?, addNewSection? }
 * addNewSection opens the screen on a fresh, empty section (create mode).
 */
const useProposalDraft = initial => {
  const [draft, dispatch] = useReducer(reducer, initial, initDraft);

  const actions = useMemo(
    () => ({
      addSection: name => dispatch({type: ACTION.ADD_SECTION, name}),
      selectSection: sectionKey => dispatch({type: ACTION.SELECT_SECTION, sectionKey}),
      renameSection: (sectionKey, name) => dispatch({type: ACTION.RENAME_SECTION, sectionKey, name}),
      removeSection: sectionKey => dispatch({type: ACTION.REMOVE_SECTION, sectionKey}),
      toggleOptional: sectionKey => dispatch({type: ACTION.TOGGLE_OPTIONAL, sectionKey}),
      toggleCustomerView: sectionKey => dispatch({type: ACTION.TOGGLE_CUSTOMER_VIEW, sectionKey}),
      setAcceptInFull: value => dispatch({type: ACTION.SET_ACCEPT_IN_FULL, value}),
      addLineItems: (sectionKey, lineItems) =>
        dispatch({type: ACTION.ADD_LINE_ITEMS, sectionKey, lineItems}),
      updateLineItem: (sectionKey, lineItemKey, changes) =>
        dispatch({type: ACTION.UPDATE_LINE_ITEM, sectionKey, lineItemKey, changes}),
      removeLineItem: (sectionKey, lineItemKey) =>
        dispatch({type: ACTION.REMOVE_LINE_ITEM, sectionKey, lineItemKey}),
      applySavedSection: (sectionKey, section) =>
        dispatch({type: ACTION.APPLY_SAVED_SECTION, sectionKey, section}),
    }),
    [],
  );

  // Flat rate / miscellaneous: an empty line the user types into.
  const addManualLineItem = useCallback(
    (sectionKey, type = PROPOSAL_ITEM_TYPE.MISC) =>
      actions.addLineItems(sectionKey, [{type, catalogId: null, name: '', unitPrice: 0, quantity: 1}]),
    [actions],
  );

  const selectedSection = draft.sections.find(section => section.key === draft.selectedKey) ?? null;

  return {draft, selectedSection, ...actions, addManualLineItem};
};

export default useProposalDraft;
