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
import LunchUpdateModal from '../../../workflow/WorkFlowModals/LunchUpdateModal';
import { UseAppContext } from '../../../AppContextLogin/LoginAppContext';
import { getCurrentStartedTimesheetWoAndAssignment } from '../../../../services/StatusChangeService';
import { fetchDetails } from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useAuthStore } from '../../../../store/globalStore';
import SharingOptionsModal from '../modals/SharingOptionsModal';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import useWorkOrderDetailsStore from '../../../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';



const WoCard = ({assignmentId, params, navigation, openModal}) => {
   const item = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId],
    shallow
  );
 const { subscribedPackages } = UseAppContext();  
 const setAllCollapsesFalse = useWorkOrderDetailsStore.getState().setAllCollapsesFalse;

  const orientation = HandleModeChange();

  const [woViewExpanded, setwoViewExpanded] = React.useState(true);
  const [lunchUpdate, setLunchUpdate] = useState(false);
  const [prevAssaignment, setPrevAssignment] = useState({});
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
    const [tagsStartY, setTagsStartY] = React.useState(0);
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

  const handleExpandCollapse = useCallback((id) => {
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



  const closeLunchUpdateModal = () => {
    setLunchUpdate(false)
  }

  const handleLunchStatusPush = useCallback(async (prevAssignment) => {
    try {
      const navWoData = await fetchDetails(
        prevAssignment?.work_order_id,
        prevAssignment?.customerId,
        item?.interfacenumber,
        prevAssignment?.status || '',
        prevAssignment?.assignment_id,
        prevAssignment?.reference_type 
      );
      SubNavigation({
        to: TOP_TABS_NAVIGATION,
        params: {
          sono: navWoData?.id,
          interfacenumber: navWoData?.interfacenumber,
          custNo: prevAssignment?.customerId,
          customerName: navWoData?.Customer?.name,
          customerDesc: navWoData?.Customer?.description
            ? navWoData?.Customer?.description
            : '',
          cookies: '',
          attachment: navWoData?.attachments,
          woObject: navWoData,
          woName: navWoData?.name || '',
          screen: Strings.DETAILS,
          assignmentId: navWoData?.assignmentId,
        },
        navigation: navigation,
      });
    } catch (error) {
      console.error('Error navigating to previous assignment:', error);
    } finally {
      setLunchUpdate(false);
      setPrevAssignment({});
    }
  }, [prevAssaignment]);


  const checkStartedTimesheetOrShowModal = async () => {

    return { blocked: false, latestStartedTimesheet };
    
    const latestStartedTimesheet = await getCurrentStartedTimesheetWoAndAssignment(
      assignmentId,
      item?.id
    );
    if (latestStartedTimesheet?.work_order_id && latestStartedTimesheet?.assignment_id) {
      if (latestStartedTimesheet.assignment_id != assignmentId) {
        setLunchUpdate(true);
        setPrevAssignment({
          work_order_id: latestStartedTimesheet.work_order_id,
          assignment_id: latestStartedTimesheet.assignment_id,
          interfaceNumber: latestStartedTimesheet.interface_number,
          customerId: latestStartedTimesheet.customer_id,
          currentWoId: item?.id,
        });
        return { blocked: true, latestStartedTimesheet };
      }
    }

  };

  const runWithTimesheetGuard = (action) => async () => {
    try {
      if(subscribedPackages?.hasVisualTechLabor) {
      const { blocked } = await checkStartedTimesheetOrShowModal();
      if (blocked) return;
      }
      await action?.();
    } catch (e) {
      console.error("Timesheet guard error", e);
    }
  };
const workorderPreferences = useAuthStore.getState().preferences.work_order;
  const Customer = useAssignmentCustomer(assignmentId);


const navigateTo = (screen) =>
  runWithTimesheetGuard(async () => {
    setAllCollapsesFalse();
    const {
      id,
      interfacenumber,
      status,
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
        params: {
          ...commonParams,
          pageName: 'equipment',
        },
        navigation,
      });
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
      },
      navigation,
    });
  });


  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        testID={WorkOrderTestIds.woCardClick}
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={async () => {
          await navigateTo(Strings.DETAILS)();
        }}>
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
              runWithTimesheetGuard={runWithTimesheetGuard}
            />

            <WoCardAddress
              assignId={assignmentId}
              address={item?.woAdress}
              statusData={item?.status_data}
            />

            <WoCardSchedule id={item?.id} assignId={assignmentId} openModal={openModal}  openShareModal={openShareModal} runWithTimesheetGuard={runWithTimesheetGuard} status={item?.status} interfaceNumber={item?.interfacenumber}   item={item}/>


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

      {lunchUpdate && (
        <LunchUpdateModal
          modalVisible={lunchUpdate}
          handleModal={closeLunchUpdateModal}
          title="Work Order in Progress"
          actions={[
            { key: 'NAVIGATE', label: 'Navigate to' }]}
          onSelectStatus={handleLunchStatusPush}
          isPrevAssignment={prevAssaignment}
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
