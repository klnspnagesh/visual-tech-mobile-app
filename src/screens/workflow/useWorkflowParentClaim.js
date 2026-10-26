import {useEffect, useRef} from 'react';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {
  WORK_ORDER_PARENT,
  getActiveWorkflowOwner,
  getActiveWorkflowParent,
  releaseWorkflowParent,
  setActiveWorkflowParent,
} from './WorkflowParent';

let nextOwnerId = 1;

/**
 * Makes `parent` (default: work order) the active workflow parent while the
 * calling screen is focused, and hands it back to the work order parent when the
 * screen loses focus or unmounts - unless another screen has claimed it since
 * (e.g. the equipment screen pushed from an estimate's workflow).
 *
 * The claim happens during render, not in an effect: child components read the
 * DB in their own mount effects, which run before this component's effects.
 *
 * Any screen that is not claiming (work order list, details, ...) therefore runs
 * with the work order parent, so the estimate tables are only ever used while an
 * estimate workflow / media / equipment screen is the one in front.
 */
const useWorkflowParentClaim = parent => {
  const resolved = parent ?? WORK_ORDER_PARENT;
  const ownerRef = useRef(null);
  if (ownerRef.current === null) {
    ownerRef.current = nextOwnerId++;
  }
  const owner = ownerRef.current;
  const isFocused = useIsFocused();
  const navigation = useNavigation();

  if (
    isFocused &&
    (getActiveWorkflowParent() !== resolved || getActiveWorkflowOwner() !== owner)
  ) {
    setActiveWorkflowParent(resolved, owner);
  }

  useEffect(() => {
    if (!isFocused) {
      releaseWorkflowParent(owner);
    }
  }, [isFocused, owner]);

  // also on the navigator's blur event, which fires with the navigation change itself,
  // so a screen pushed on top never starts while this one still holds the parent
  useEffect(
    () => navigation?.addListener?.('blur', () => releaseWorkflowParent(owner)),
    [navigation, owner],
  );

  useEffect(() => () => releaseWorkflowParent(owner), [owner]);

  return resolved;
};

export default useWorkflowParentClaim;
