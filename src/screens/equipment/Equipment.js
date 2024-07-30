import React, {useEffect, useState} from 'react';
import {View, Text, ScrollView, SafeAreaView} from 'react-native';
import EquipmentStyles from './EquipmentStyles';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import Strings from '../../utils/Strings';
import {SearchDimensions, FontsFamily} from '../../utils/Values';
import Search from '../workorder/search/Search';
import NotesStyles from '../notes/notesStyles';
import ColorModal from '../workorderdetails/ColorModal';
import Colors from '../../utils/Colors';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import EquipDynamicHeader from '../../components/molecules/EquipDynamicHeader';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import EquipmentCard from './components/EquipmentCard';

import EquipmentFilters from './components/filters/EquipmentFilters';
import {useFocusEffect} from '@react-navigation/native';
import TagModal from '../workorderdetails/TagModal';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import moment from 'moment';
const Equipment = ({route, navigation, dynamicHeader, eqptData}) => {
  const {fontSize, iconSize} = useFontSize();
  const woId = route?.params?.custId
    ? route?.params.woId
    : route?.params?.wonum;
  const custId = route?.params?.custId
    ? route?.params.custId
    : route?.params?.custItem;

  const [WoData, setWoData] = useState(null);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [workOrderAttachments] = React.useState('');
  const [woViewExpanded] = React.useState(true);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [TagFullName, SetTagFullName] = React.useState({});
  const [Wonum] = React.useState('');
  const [tagsArr, setTagsArr] = React.useState([]);
  const [settagViewExpanded] = React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [uId, setUId] = React.useState(null);

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter].filter(
          item =>
            item?.equipment_type
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) ||
            item?.serial_number?.toLowerCase().includes(lowercaseText) ||
            item?.model_number?.toLowerCase().includes(lowercaseText),
          // item?.model_number?.some(tag =>
          //   tag.name?.toLowerCase().includes(lowercaseText),
          //     ),
        )
      : woListforFilter;
    setWorkOrderList(searchResults);
    setSearch(text);
  };

  const tagUpdated = value => {
    const updateTagArr = tagsArr.filter(it => it.id !== value.id);
    setTagsArr(updateTagArr);
  };

  const getWorkOrdersDetails = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(woId, user, custId);
    setUId(user);

    const data = dynamicHeader ? eqptData : res?.WorkOrderDetails?.equipments;
    const sortedWList = [...data].sort(function (a, b) {
      const dateA = new Date(a.created_date);
      const dateB = new Date(b.created_date);
      return dateB - dateA;
    });
    setWorkOrderList(sortedWList);
    setWoListforFilter(sortedWList);

    setWoData(res);

    // Delay setLoading(false) for 500 milliseconds
    setTimeout(() => {
      setLoading(false);
    }, 20); // Adjust the delay time as needed
  }, [woId, custId, dynamicHeader, eqptData]);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };
  useFocusEffect(
    React.useCallback(() => {
      setServiceId('');
      setEquipmentId('');
      setWorkflowId('');
      setSearch('');
      getWorkOrdersDetails();

      return () => {
        // Cleanup code here (if necessary)
      };
    }, [getWorkOrdersDetails]),
  );

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };
  const sortSerialNo = typeofSort => {
    const sortedWList = [...woListforFilter].sort(function (a, b) {
      return typeofSort === 'asc'
        ? a.serial_number - b.serial_number
        : b.serial_number - a.serial_number;
    });

    setWorkOrderList(sortedWList);
  };
  const handleSnoFilter = bool => {
    bool === true ? sortSerialNo('asc') : sortSerialNo('desc');
  };
  const modelSort = typeofSort => {
    const sortedWList = [...woListforFilter].sort(function (a, b) {
      return typeofSort === 'asc'
        ? a.model_number - b.model_number
        : b.model_number - a.model_number;
    });

    setWorkOrderList(sortedWList);
  };
  const handleModelfilter = bool => {
    bool === true ? modelSort('asc') : modelSort('desc');
  };
  const etypeSort = typeofSort => {
    const sortedWList = [...woListforFilter].sort(function (a, b) {
      const typeA = a.equipment_type.toUpperCase(); // Convert to uppercase for case-insensitive sorting
      const typeB = b.equipment_type.toUpperCase();

      if (typeofSort === 'asc') {
        return typeA.localeCompare(typeB);
      } else {
        return typeB.localeCompare(typeA);
      }
    });

    setWorkOrderList(sortedWList);
  };
  const handleEqTypeFilter = bool => {
    bool === true ? etypeSort('asc') : etypeSort('desc');
  };

  return (
    <SafeAreaView style={EquipmentStyles.mainView}>
      {!dynamicHeader && (
        <EquipDynamicHeader
          title={'Equipment Info'}
          route={route.params}
          navigation={navigation}
          reload={''}
        />
      )}
      <EquipmentFilters
        handleWOnumberfilter={handleSnoFilter}
        handleWODatefilter={handleModelfilter}
        handleStatusFilter={handleEqTypeFilter}
      />
      <View style={EquipmentStyles.mainView}>
        <View style={NotesStyles.searchTop}>
          <Search
            onChangeText={text => searchFilterFunction(text)}
            placeholder={Strings.SEARCH}
            value={search}
            width={SearchDimensions.WIDTH}
            height={SearchDimensions.HEIGHT}
            backgroundColor={Colors.searchbgColor}
            inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
            borderBottomWidth={2}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
          />
        </View>

        {loading ? (
          <WorkOrderSkeleton />
        ) : (
          <View style={EquipmentStyles.mainElseView}>
            {dynamicHeader ? (
              <View>
                {workOrderList?.length > 0 ? (
                  <ScrollView>
                    {workOrderList.map((item, index) => (
                      <EquipmentCard
                        key={index}
                        item={item}
                        index={index}
                        woViewExpanded={woViewExpanded}
                        settagViewExpanded={settagViewExpanded}
                        handlerClick={handlerClick}
                        handlerLongClick={handlerLongClick}
                        navigation={navigation}
                        woId={woId}
                        uId={uId}
                        route={route}
                      />
                    ))}

                    <View style={EquipmentStyles.bottomStyle} />
                  </ScrollView>
                ) : (
                  <Text style={EquipmentStyles.noeqptTxt(fontSize)}>
                    {Strings.NOEQUIPMENTS}
                  </Text>
                )}
              </View>
            ) : (
              <View>
                {WoData &&
                WoData.WorkOrderDetails &&
                workOrderList?.length > 0 ? (
                  <ScrollView>
                    {workOrderList.map((item, index) => (
                      <EquipmentCard
                        key={index}
                        item={item}
                        index={index}
                        woViewExpanded={woViewExpanded}
                        settagViewExpanded={settagViewExpanded}
                        handlerClick={handlerClick}
                        handlerLongClick={handlerLongClick}
                        navigation={navigation}
                        woId={woId}
                        uId={uId}
                        route={route}
                      />
                    ))}

                    <View style={EquipmentStyles.bottomStyle} />
                  </ScrollView>
                ) : (
                  <Text style={EquipmentStyles.noeqptTxt(fontSize)}>
                    {Strings.NOEQUIPMENTS}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}
        <View style={EquipmentStyles.gapView} />

        {/* <ColorModal
          handlecolorModal={() => setColorModalVisible(false)}
          handleCloseModal={ColorModalVisible}
          navigation={navigation}
          serviceId={serviceId}
          equipmentId={equipmentId}
          workflowId={workflowId}
          onNewTagPush={''}
          handleClearAction={handleClearAction}
        /> */}

        <TagModal
          handlecolorModal={() => setColorModalVisible(!ColorModalVisible)}
          ColorModalVisible={ColorModalVisible}
        />

        <DeleteTagModal
          handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
          handleDeleteTagCloseModal={DeleteTagModalVisible}
          navigation={navigation}
          tagname={DeleteTag}
          tagupdate={value => tagUpdated(value)}
        />
        <TagNameModal
          handleTagNameModal={() => setTagNameModalVisible(false)}
          handleTagNameCloseModal={TagNameModalVisible}
          navigation={navigation}
          tagfullname={TagFullName}
          workordernum={Wonum}
        />
        <WoListImageModal
          ImageModal={() => setImageModalVisible(false)}
          handleImage={ImageModalVisible}
          activeObject={WoImage}
          customerNum={custId}
          workOrderAttachments={workOrderAttachments}
          SetActiveObject={SetWoImage}
        />
      </View>
    </SafeAreaView>
  );
};

export default Equipment;
