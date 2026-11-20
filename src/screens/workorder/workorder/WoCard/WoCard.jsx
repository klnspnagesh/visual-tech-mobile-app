import {
  View,
  TouchableHighlight,
  StyleSheet,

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
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { scale } from '../../../../utils/Responsive';
import { UseAppContext } from '../../../AppContextLogin/LoginAppContext';
import { getReadOnlyParams } from '../workOrderUtils/WorkOrderUtils';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { canDownloadRemoteWorkOrder, downloadRemoteWorkOrder } from '../workOrderUtils/RemoteWorkOrderPreview';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';



const WoCard = ({assignmentId, params, navigation, openModal, walkthroughTourId = null}) => {
  const item = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId],
    shallow
  );
 const { subscribedPackages } = UseAppContext();
 const canDeleteWoListTag = getRolePermission('workOrders.list.tags.delete');
  const cardTourRef = useWalkthroughTarget(walkthroughTourId, 'card');
  const tagsTourRef = useWalkthroughTarget(walkthroughTourId, 'tags');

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
    if (!canDeleteWoListTag) return;
    const deleteTagById = useWorkOrderListStore.getState().deleteTagById;
    deleteTagById(value?.id, item?.id);
  };

  const handlerLongClick = tag => {
    if (!canDeleteWoListTag) return;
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
  }, []);

  const workorderPreferences = useAuthStore.getState().preferences.work_order;
  const Customer = useAssignmentCustomer(assignmentId);

  const isRemotePreview = !!item?.isRemotePreview;

  const navigateTo = useCallback((screen) => async () => {
    let targetAssignmentId = assignmentId;
    // A preview isn't on the device yet. Its download starts now and the details tabs open straight
    // away on the preview; TopTabsNavigation swaps in the downloaded ids once it lands.
    if (isRemotePreview) {
      if (!(await canDownloadRemoteWorkOrder(assignmentId))) return;
      const download = downloadRemoteWorkOrder(assignmentId);
      // Equipment isn't a details tab and can't pick the ids up later, so it waits for them.
      if (screen === EQUIPMENT) {
        targetAssignmentId = await download;
        if (!targetAssignmentId) return;
      }
    }

    const store = useWorkOrderListStore.getState();
    const targetItem = isRemotePreview ? store.workOrdersById[targetAssignmentId] ?? item : item;
    const targetCustomer = isRemotePreview
      ? store.customersById[store.assignments[targetAssignmentId]?.customerId] ?? Customer
      : Customer;
    const {
      id,
      interfacenumber,
      name,
      attachments,
    } = targetItem || {};

    const commonParams = {
      sono: id,
      interfacenumber,
      custNo: targetCustomer?.id,
      customerName: targetCustomer?.name,
      customerDesc: targetCustomer?.description || '',
      woId: id,
      custId: targetCustomer?.id,
      assignmentId: MathTruncHandler(targetAssignmentId),
    };

    if (screen === EQUIPMENT) {
      return SubNavigation({
        to: EQUIPMENT,
        params: { ...commonParams, pageName: 'equipment' },
        navigation,
      });
    }
    let readOnlyParams = {};
    // For a preview this runs in TopTabsNavigation once the real ids are in.
    if (!isRemotePreview) {
      try {
        readOnlyParams = await getReadOnlyParams(subscribedPackages, targetAssignmentId, id);
      } catch (e) {
        console.error('getReadOnlyParams failed, navigating without readOnly check:', e);
      }
    }

    SubNavigation({
      to: TOP_TABS_NAVIGATION,
      params: {
        ...commonParams,
        cookies: params?.cookies,
        attachment: attachments,
        woObject: targetItem,
        woName: name || '',
        screen,
        assignmentId: targetAssignmentId,
        workorderPreferences,
        ...readOnlyParams,
      },
      navigation,
    });
  }, [item, isRemotePreview, Customer, assignmentId, params, navigation, workorderPreferences, subscribedPackages]);

  return (
    <View ref={cardTourRef} collapsable={false} style={styles.listPageMainView}>
      <TouchableHighlight
        testID={work_order_test_ids.work_order_card_click}
        // Not one accessibility element: the card holds its own buttons and
        // labelled fields, which iOS would otherwise hide from Appium.
        accessible={false}
        accessibilityLabel={work_order_test_ids.work_order_card_click}
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={navigateTo(Strings.DETAILS)}>
        <View key={assignmentId}>
          <>

            <WoCardHeader
              name={item?.name}
              sono={item?.id}
              assignId={assignmentId}
              interfaceNumber={item?.interfacenumber ? item?.interfacenumber : item?.id}
              handleExpandCollapse={handleExpandCollapse}
              navigation={navigation}
              item={item}
              isRemotePreview={isRemotePreview}
            />

            <WoCardAddress
              assignId={assignmentId}
              address={item?.woAdress}
              statusData={item?.status_data}
              walkthroughTourId={walkthroughTourId}
            />

            <WoCardSchedule
              id={item?.id}
              assignId={assignmentId}
              openModal={openModal}
              openShareModal={openShareModal}
              status={item?.status}
              interfaceNumber={item?.interfacenumber}
              item={item}
              isRemotePreview={isRemotePreview}
              walkthroughTourId={walkthroughTourId}
            />

            {woViewExpanded && (
              <View>
                <View ref={tagsTourRef} collapsable={false}>
                <DynamicTagRow
                  tags={tagsById}
                  expanded={expanded}
                  setExpanded={setExpanded}
                  showDots={showDots}
                  setShowDots={setShowDots}
                  scrollWidth={scrollWidth}
                  iconStyle={Workorderstyles.iconHorizontal}
                  onLongPressTag={handlerLongClick}
                  instanceId={assignmentId}
                />
                </View>
                <WoCardStatsRow
                  woId={item?.id}
                  assignId={assignmentId}
                  navigation={navigation}
                  navigateTo={navigateTo}
                  description={item?.description}
                  workComment={item?.work_comment}
                  billComment={item?.bill_comment}
                  isRemotePreview={isRemotePreview}
                  previewMediaCount={item?.media_count}
                  walkthroughTourId={walkthroughTourId}
                />
              </View>
            )}
          </>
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
const styles = StyleSheet.create({
  listPageMainView: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#CCCCCC',
    marginTop: scale(6),
    borderRadius: 5,
    marginHorizontal: scale(6)
  },
});

