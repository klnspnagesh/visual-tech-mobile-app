import {
  View,
  TouchableHighlight,

} from 'react-native';
import React, { useCallback, useState } from 'react';
import Workorderstyles from './../WorkorderStyles';
import {replaceNavigation, SubNavigation} from '../../../../navigation/SubNavigation';
import {
  TOP_TABS_NAVIGATION,

  WINDOWWIDTH,
} from '../../../../utils/constants';

import Colors, {getContrastTextColor} from '../../../../utils/Colors';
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
import { useAssignmentTags } from '../../../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';



const WoCard = ({assignmentId, params, navigation, openModal}) => {
   const item = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId],
    shallow
  );
  const customerData = useWorkOrderListStore((state) => state.customersById[state.assignments[assignmentId]?.customerId]);
  

  const orientation = HandleModeChange();

  const [woViewExpanded, setwoViewExpanded] = React.useState(true);

  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [tagsArr, setTagsArr] = React.useState(item?.tags);
    const [tagsStartY, setTagsStartY] = React.useState(0);
const [expanded, setExpanded] = React.useState(false);
const [showDots, setShowDots] = React.useState(false);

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
      const deleteTagById = useWorkOrderListStore((state) => state.deleteTagById);
  

  const tagUpdated = value => {
    deleteTagById(value?.id);
  };




  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handleExpandCollapse = useCallback((id) => {
    setwoViewExpanded(prevState => !prevState);
  }, []);

  const showWorkOrdersHandle = React.useCallback(async val => {
    setwoViewExpanded(val);
  }, []);

  React.useEffect(() => {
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



  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        testID={WorkOrderTestIds.woCardClick}
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={() => {
          SubNavigation({
            to: TOP_TABS_NAVIGATION,
            params: {
              sono: item?.id,
              interfacenumber: item?.interfacenumber,
              custNo: customerData?.id,
              customerName: customerData?.name,
              customerDesc: customerData?.description
                ? customerData?.description
                : '',
              jobStatus: item?.status,
              cookies: params?.cookies,
              attachment: item?.attachments,
              woObject: item,
              woName: item?.name || '',
              screen: Strings.DETAILS,
              assignmentId: assignmentId,
            },
            navigation: navigation,
          });
        }}>
        <View key={item?.id}>
          <View style={Workorderstyles.woView}>

            <WoCardHeader
              name={item?.name}
              sono={item?.id}
              assignId={assignmentId}
              interfaceNumber={item?.interfacenumber ? item?.interfacenumber : item?.id}
              handleExpandCollapse={handleExpandCollapse} isRecentViewExist={item?.isRecentViewExist} 
              navigation={navigation}
              item={item}
            />

            <WoCardAddress
              assignId={assignmentId}
              address={item?.woAdress}
              statusData={item?.statusData}
              status={item?.status}
            />

            <WoCardSchedule address={item?.woAdress} id={item?.id} assignId={assignmentId} openModal={openModal} />


            {woViewExpanded === true && (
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
                <WoCardStatsRow item={item} assignId={assignmentId} navigation={navigation} />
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

     
    </View>
  );
};

export default WoCard;
