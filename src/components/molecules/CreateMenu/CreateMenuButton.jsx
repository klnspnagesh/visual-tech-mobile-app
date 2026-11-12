import React from 'react';
import {View} from 'react-native';
import ActionMenu from '../ActionMenu';
import useCreateMenuItems from './useCreateMenuItems';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import AddIcon from '../../../assets/Images/plus.svg';

/**
 * The header "+" button and its create menu. Hidden when no option is allowed; with a
 * single allowed option (e.g. no estimates.list.create) "+" goes straight to it.
 */
const CreateMenuButton = ({navigation, hasAssignments, iconSize, style, tourRef}) => {
  const items = useCreateMenuItems({navigation, hasAssignments});

  const menu = (
    <ActionMenu
      items={items}
      directWhenSingle
      triggerStyle={style}
      triggerTestID={work_order_test_ids.work_order_creation}>
      <AddIcon width={iconSize} height={iconSize} />
    </ActionMenu>
  );

  // tourRef: a page tour's target ref. The wrapper only exists while there is
  // something to point at, so a role with no create option keeps its layout.
  if (!tourRef || !items?.length) return menu;
  return (
    <View ref={tourRef} collapsable={false}>
      {menu}
    </View>
  );
};

export default CreateMenuButton;
