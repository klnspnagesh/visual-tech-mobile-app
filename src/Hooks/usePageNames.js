import {useCallback, useMemo} from 'react';
import {useRolePermissionsStore} from '../store/globalStore';
import {
  applyRenames,
  buildRenamePairs,
  ownNodeLabel,
  pageTitleFor,
  termFor,
} from '../utils/permissionTerms';

// Page names set per integration / sponsor (web: Settings > User Setup >
// Page Names), loaded with the permission tree at login and on refresh.
// Every hook returns built-in text until names load and when nothing was
// renamed. See src/utils/permissionTerms.js for the rules.
//
// Display text only: keep comparing routes, switches and Strings.* against
// the built-in text, and rename at the point it is rendered.

/** The whole { path: name } map, or null. */
export const usePageLabels = () =>
  useRolePermissionsStore(state => state.permissionLabels);

const usePairs = labels => useMemo(() => buildRenamePairs(labels), [labels]);

/**
 * const title = usePageTitle('workOrders', Strings.WORKORDERS);
 * The sponsor's name for a page as set ("Jobs"), else the built-in title with
 * page renames applied.
 */
export const usePageTitle = (pageKey, builtIn) => {
  const labels = usePageLabels();
  const pairs = usePairs(labels);
  return useMemo(
    () => pageTitleFor(labels, pairs, pageKey, builtIn),
    [labels, pairs, pageKey, builtIn],
  );
};

/**
 * const rt = useRenamedText();  ...  {rt('Create Work Order')}
 * Swaps every renamed page into built-in text ("Work Order #12" -> "Job #12").
 */
export const useRenamedText = () => {
  const pairs = usePairs(usePageLabels());
  return useCallback(text => applyRenames(text, pairs), [pairs]);
};

/**
 * const nt = useNodeText();  ...  {nt('workOrders.list.create', 'Create Work Order')}
 * For a control tied to one permission node: that node's own name when set,
 * otherwise the built-in text with page renames.
 */
export const useNodeText = () => {
  const labels = usePageLabels();
  const pairs = usePairs(labels);
  return useCallback(
    (path, text) => ownNodeLabel(labels, path) || applyRenames(text, pairs),
    [labels, pairs],
  );
};

/**
 * const term = useTerm();  ...  `Create ${term('workOrders')}`
 * A page's current name by key, for new code. Options: { plural, lower }.
 */
export const useTerm = () => {
  const labels = usePageLabels();
  return useCallback((pageKey, options) => termFor(labels, pageKey, options), [labels]);
};

// Outside React (alerts, toasts, PDF builders): the last loaded names.
// Pairs are rebuilt only when the label map itself changes.
let cachedLabels;
let cachedPairs = [];
export const renameText = text => {
  const labels = useRolePermissionsStore.getState().permissionLabels;
  if (labels !== cachedLabels) {
    cachedLabels = labels;
    cachedPairs = buildRenamePairs(labels);
  }
  return applyRenames(text, cachedPairs);
};

export const term = (pageKey, options) =>
  termFor(useRolePermissionsStore.getState().permissionLabels, pageKey, options);
