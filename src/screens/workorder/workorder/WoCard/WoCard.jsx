import {
  View,
  TouchableHighlight,

} from 'react-native';
import React, { useCallback, useEffect, useState } from 'react';
import Workorderstyles from './../WorkorderStyles';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {
  EQUIPMENT,
  TOP_TABS_NAVIGATION,

  WINDOWWIDTH,
} from '../../../../utils/constants';

import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';

import DeleteTagModal from '../../../workorder/modals/tagdeletemodal/DeleteTagModal';
import {useFontSize} from '../../../../components/FontSizeContext';
import {EventRegister} from 'react-native-event-listeners';

import { isTablet } from 'react-native-device-info';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { WorkOrderTestIds } from '../../../../utils/AutomationTestId';
import DynamicTagRow from '../../../../components/DynamicTagRow';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { shallow } from 'zustand/shallow';
import WoCardHeader from './../WoCard/WoCardHeader';
import WoCardAddress from './../WoCard/WoCardAddress';
import WoCardSchedule from './../WoCard/WoCardSchedule';
import WoCardStatsRow from './../WoCard/WoCardStatsRow';
import { useAssignmentCustomer, useAssignmentTags } from '../../../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';
import { useAuthStore } from '../../../../store/globalStore';
import SharingOptionsModal from '../modals/SharingOptionsModal';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { UseAppContext } from '../../../AppContextLogin/LoginAppContext';
import { getCurrentStartedTimesheetWoAndAssignment } from '../../../../services/StatusChangeService';


const WoCard = ({assignmentId, params, navigation, openModal}) => {
  const item = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId],
    shallow
  );

  const orientation = HandleModeChange();

  const [woViewExpanded, setwoViewExpanded] = React.useState(true);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [tagsStartY] = React.useState(0);
  const [expanded, setExpanded] = React.useState(false);
  const [showDots, setShowDots] = React.useState(false);
  const [selectedWO, setSelectedWO] = useState(null);
  const [modalType, setModalType] = useState(null);

  const scrollWidth =
    tagsStartY <= 100 - 1
      ? orientation !== 'LANDSCAPE'
        ? WINDOWWIDTH * 0.68
        : isTablet()
        ? WINDOWWIDTH * 1.4
        : WINDOWWIDTH * 1.6
      : orientation !== 'LANDSCAPE'
      ? WINDOWWIDTH
      : isTablet()
      ? WINDOWWIDTH * 1.6
      : WINDOWWIDTH * 1.9;
  const tagsById = useAssignmentTags(assignmentId);

  const tagUpdated = value => {
    const deleteTagById = useWorkOrderListStore.getState().deleteTagById;
    deleteTagById(value?.id, item?.id);
  };

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const openShareModal = useCallback((type, workOrder) => {
    setSelectedWO(workOrder);
    setModalType(type);
  }, []);

  const closeShareModal = useCallback(() => {
    setSelectedWO(null);
    setModalType(null);
  }, []);

  const handleExpandCollapse = useCallback(() => {
    setwoViewExpanded(prevState => !prevState);
  }, []);

  const showWorkOrdersHandle = useCallback(async val => {
    setwoViewExpanded(val);
  }, []);

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'SHOW_OPEN_WORKORDERS',
      newStatus => {
        showWorkOrdersHandle(newStatus);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showWorkOrdersHandle]);

  const workorderPreferences = useAuthStore.getState().preferences.work_order;
  const Customer = useAssignmentCustomer(assignmentId);
  const { subscribedPackages } = UseAppContext();

  const navigateTo = useCallback((screen) => async () => {
    const {
      id,
      interfacenumber,
      name,
      attachments,
    } = item || {};

    const commonParams = {
      sono: id,
      interfacenumber,
      custNo: Customer?.id,
      customerName: Customer?.name,
      customerDesc: Customer?.description || '',
      woId: id,
      custId: Customer?.id,
      assignmentId: MathTruncHandler(assignmentId),
    };

    if (screen === EQUIPMENT) {
      return SubNavigation({
        to: EQUIPMENT,
        params: { ...commonParams, pageName: 'equipment' },
        navigation,
      });
    }

    let readOnlyParams = {};
    if (subscribedPackages?.hasVisualTechLabor) {
      const latest = await getCurrentStartedTimesheetWoAndAssignment(
        MathTruncHandler(assignmentId),
        id,
      );
      if (
        latest?.work_order_id &&
        latest?.assignment_id &&
        latest.assignment_id != MathTruncHandler(assignmentId)
      ) {
        readOnlyParams = {
          isReadOnly: true,
          prevAssignment: {
            work_order_id: latest.work_order_id,
            assignment_id: latest.assignment_id,
            interfaceNumber: latest.interface_number,
            customerId: latest.customer_id,
            currentWoId: id,
          },
        };
      }
    }

    SubNavigation({
      to: TOP_TABS_NAVIGATION,
      params: {
        ...commonParams,
        cookies: params?.cookies,
        attachment: attachments,
        woObject: item,
        woName: name || '',
        screen,
        assignmentId,
        workorderPreferences,
        ...readOnlyParams,
      },
      navigation,
    });
  }, [item, Customer, assignmentId, params, navigation, workorderPreferences, subscribedPackages]);

  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        testID={WorkOrderTestIds.woCardClick}
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={navigateTo(Strings.DETAILS)}>
        <View key={assignmentId}>
          <View style={Workorderstyles.woView}>

            <WoCardHeader
              name={item?.name}
              sono={item?.id}
              assignId={assignmentId}
              interfaceNumber={item?.interfacenumber ? item?.interfacenumber : item?.id}
              handleExpandCollapse={handleExpandCollapse}
              navigation={navigation}
              item={item}
            />

            <WoCardAddress
              assignId={assignmentId}
              address={item?.woAdress}
              statusData={item?.status_data}
            />

            <WoCardSchedule
              id={item?.id}
              assignId={assignmentId}
              openModal={openModal}
              openShareModal={openShareModal}
              status={item?.status}
              interfaceNumber={item?.interfacenumber}
            />

            {woViewExpanded && (
              <View>
                <DynamicTagRow
                  tags={tagsById}
                  expanded={expanded}
                  setExpanded={setExpanded}
                  showDots={showDots}
                  setShowDots={setShowDots}
                  scrollWidth={scrollWidth}
                  iconStyle={Workorderstyles.iconHorizontal}
                  onLongPressTag={handlerLongClick}
                />
                <WoCardStatsRow woId={item?.id} assignId={assignmentId} navigation={navigation} navigateTo={navigateTo} description={item?.description}/>
              </View>
            )}
          </View>
        </View>
      </TouchableHighlight>

      {DeleteTagModalVisible && (
        <DeleteTagModal
          handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
          handleDeleteTagCloseModal={DeleteTagModalVisible}
          navigation={navigation}
          tagname={DeleteTag}
          tagupdate={value => tagUpdated(value)}
        />
      )}

      {modalType === "SHARE" && selectedWO && (
        <SharingOptionsModal
          visible={true}
          close={closeShareModal}
          url={selectedWO}
          item={item}
          custId={Customer?.id}
        />
      )}
    </View>
  );
};

export default WoCard;
