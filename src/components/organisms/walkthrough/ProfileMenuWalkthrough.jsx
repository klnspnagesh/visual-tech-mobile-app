import React, {useMemo} from 'react';
import Walkthrough from './Walkthrough';
import {useProfileMenuBody, withProfileMenuBody} from './useProfileMenuStep';

/**
 * A page tour whose 'profile' step lists this user's settings drawer (see
 * useProfileMenuStep.js). Takes the same props as Walkthrough.
 *
 * The drawer's checks (connection, AI package, permissions) are read here, in
 * this leaf, so the screen hosting the tour doesn't re-render when they change.
 */
const ProfileMenuWalkthrough = ({steps, ...props}) => {
  const profileMenuBody = useProfileMenuBody();
  const resolvedSteps = useMemo(
    () => withProfileMenuBody(steps, profileMenuBody),
    [steps, profileMenuBody],
  );
  return <Walkthrough {...props} steps={resolvedSteps} />;
};

export default React.memo(ProfileMenuWalkthrough);
