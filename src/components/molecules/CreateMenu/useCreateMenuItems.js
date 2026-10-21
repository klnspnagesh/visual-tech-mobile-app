import {useMemo} from 'react';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {useLoginDetailsStore} from '../../../store/globalStore';
import {useRolePermission} from '../../../utils/rolePermissions';
import {transactionType} from '../../../utils/constants';
import Strings from '../../../utils/Strings';
import {molecules_common_test_ids} from '../../../utils/AutomationTestId';
import {CREATE_ESTIMATE_MODE} from '../../../screens/estimate/estimateConstants';
import CreateWorkOrderIcon from '../../../assets/Images/CreateWorkOrder.svg';
import CreateTaskIcon from '../../../assets/Images/CreateTask.svg';
import CreateEstimateIcon from '../../../assets/Images/CreateEstimate.svg';

/**
 * Builds the "+" create menu for the header.
 *
 * To add an option, append an entry with:
 *   visible  - role / feature check; false hides the option
 *   disabled - true shows it greyed out and blocks the press
 *   onPress  - what the option does
 * ActionMenu applies both flags, and hides the "+" when nothing is visible.
 * When only one option is visible (e.g. estimates.list.create is off), "+" runs it
 * directly instead of opening a one-item menu (CreateMenuButton, directWhenSingle).
 *
 * Read permissions with useRolePermission (reactive) rather than
 * getRolePermission, so the menu updates when permissions finish loading.
 */
const useCreateMenuItems = ({navigation, hasAssignments}) => {
  const createWOEnable = useLoginDetailsStore(state => state.create_work_order);
  const canCreateWorkOrder = useRolePermission('workOrders.list.create');
  // TODO: gate on 'tasks.list.create' once that permission key exists server-side.
  const canCreateTask = true;
  const canCreateEstimate = useRolePermission('estimates.list.create');

  return useMemo(
    () => [
      {
        key: 'create_work_order',
        label: Strings.CREATE_WO,
        Icon: CreateWorkOrderIcon,
        visible: !!(createWOEnable && canCreateWorkOrder),
        testID: molecules_common_test_ids.create_menu_work_order,
        onPress: () => {
          if (hasAssignments) {
            SubNavigation({to: Strings.CREATE_WORKORDER, navigation});
          } else {
            SubNavigation({
              to: Strings.CREATE_WORKORDER_UI,
              params: {type: transactionType.TYPE_ADD},
              navigation,
            });
          }
        },
      },
      {
        key: 'create_task',
        label: Strings.CREATE_TASK,
        Icon: CreateTaskIcon,
        visible: !!canCreateTask,
        testID: molecules_common_test_ids.create_menu_task,
        onPress: () =>
          SubNavigation({
            to: Strings.CREATE_TASK_UI,
            navigation,
          }),
      },
      {
        key: 'create_estimate',
        label: Strings.CREATE_ESTIMATE,
        Icon: CreateEstimateIcon,
        visible: !!canCreateEstimate,
        testID: molecules_common_test_ids.create_menu_estimate,
        onPress: () =>
          SubNavigation({
            to: Strings.CREATE_ESTIMATE_SCREEN,
            params: {mode: CREATE_ESTIMATE_MODE.CREATE},
            navigation,
          }),
      },
    ],
    [
      navigation,
      hasAssignments,
      createWOEnable,
      canCreateWorkOrder,
      canCreateTask,
      canCreateEstimate,
    ],
  );
};

export default useCreateMenuItems;
