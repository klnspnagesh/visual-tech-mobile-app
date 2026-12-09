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

  // No option for this role: ActionMenu would draw nothing, and an empty wrapper
  // would still take a slot (and a gap) in the header row, so render nothing.
  if (!items.some(item => item.visible !== false)) return null;
  // Always the same wrapper (tourRef: a page tour's target ref, which may be
  // registered under no tour), so the menu isn't remounted when it changes.
  return (
    <View ref={tourRef} collapsable={false}>
      {menu}
    </View>
  );
};

export default CreateMenuButton;
