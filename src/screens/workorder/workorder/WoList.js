import {
  View,
  TouchableHighlight,

} from 'react-native';
import React, { useCallback, useState } from 'react';
import Workorderstyles from './WorkorderStyles';
import {replaceNavigation, SubNavigation} from '../../../navigation/SubNavigation';
import {
  TOP_TABS_NAVIGATION,

  WINDOWWIDTH,
} from '../../../utils/constants';

import Colors, {getContrastTextColor} from '../../../utils/Colors';
import Strings from '../../../utils/Strings';

import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import {useFontSize} from '../../../components/FontSizeContext';
import {EventRegister} from 'react-native-event-listeners';

import { isTablet } from 'react-native-device-info';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { WorkOrderTestIds } from '../../../utils/AutomationTestId';
import DynamicTagRow from '../../../components/DynamicTagRow';
import { useWorkOrderListStore } from '../Store/WorkOrderListStore';
import { shallow } from 'zustand/shallow';
import WoCardHeader from './WoCard/WoCardHeader';
import WoCardAddress from './WoCard/WoCardAddress';
import WoCardSchedule from './WoCard/WoCardSchedule';
import WoCardStatsRow from './WoCard/WoCardStatsRow';



const WoList = ({assignmentId, params, navigation, openModal}) => {
   const item = useWorkOrderListStore(
    (state) => state.workOrderMapByAssignmentId[assignmentId],
    shallow
  );
  const {fontSize, iconSize} = useFontSize();
  const orientation = HandleModeChange();
  const CustNo = item?.Customer?.id;
  const assignId = item?.assignment_id ?? item?.assignmentId ?? "";

  const [woViewExpanded, setwoViewExpanded] = React.useState(true);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    React.useState(false);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [tagsArr, setTagsArr] = React.useState(item?.tags);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [sharingModal, setSharingModal] = React.useState(false);
  const [shareURL, setShareURL] = React.useState('');
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [prevAssaignment, setPrevAssignment] = useState({});
    const [tagsStartY, setTagsStartY] = React.useState(0);
    const tagsViewRef = React.useRef(null);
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

  

  const tagUpdated = value => {
    const updateTagArr = tagsArr.filter(it => it.id !== value.id);
    setTagsArr(updateTagArr);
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
              custNo: item?.Customer?.id,
              customerName: item?.Customer?.name,
              customerDesc: item?.Customer?.description
                ? item?.Customer?.description
                : '',
              jobStatus: item?.status,
              cookies: params?.cookies,
              attachment: item?.attachments,
              woObject: item,
              woName: item?.name || '',
              screen: Strings.DETAILS,
              assignmentId: assignId,
            },
            navigation: navigation,
          });
        }}>
        <View key={item.id}>
          <View style={Workorderstyles.woView}>

            <WoCardHeader
              name={item?.name}
              sono={item?.id}
              assignId={assignId}
              interfaceNumber={item?.interfacenumber ? item?.interfacenumber : item?.id}
              handleExpandCollapse={handleExpandCollapse} isRecentViewExist={item?.isRecentViewExist} 
              navigation={navigation}
              item={item}
            />

            <WoCardAddress
              customerName={item?.Customer?.name}
              address={item?.woAdress}
              statusData={item?.statusData}
              status={item?.status}
            />

            <WoCardSchedule TechData={item?.Technician} address={item?.woAdress} id={item?.id} assignId={assignId} custId={item?.Customer?.id} contactData={item?.contact || item?.primaryContact} openModal={openModal} />


            {woViewExpanded === true && (
              <View>
                <DynamicTagRow
                  tags={tagsArr}
                  expanded={expanded}
                  setExpanded={setExpanded}
                  showDots={showDots}
                  setShowDots={setShowDots}
                  scrollWidth={scrollWidth}
                  iconStyle={Workorderstyles.iconHorizontal}
                  onLongPressTag={handlerLongClick}
                />
                <WoCardStatsRow item={item} assignId={assignId} navigation={navigation} />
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

export default WoList;
