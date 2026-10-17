import React from 'react';
import ActionMenu from '../ActionMenu';
import useCreateMenuItems from './useCreateMenuItems';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import AddIcon from '../../../assets/Images/plus.svg';

/**
 * The header "+" button and its create menu. Hidden when no option is allowed; with a
 * single allowed option (e.g. no estimates.list.create) "+" goes straight to it.
 */
const CreateMenuButton = ({navigation, hasAssignments, iconSize, style}) => {
  const items = useCreateMenuItems({navigation, hasAssignments});

  return (
    <ActionMenu
      items={items}
      directWhenSingle
      triggerStyle={style}
      triggerTestID={work_order_test_ids.work_order_creation}>
      <AddIcon width={iconSize} height={iconSize} />
    </ActionMenu>
  );
};

export default CreateMenuButton;
