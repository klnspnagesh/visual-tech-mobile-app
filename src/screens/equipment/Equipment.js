import React, {useEffect, useState} from 'react';
import {View, Text, ScrollView} from 'react-native';
import EquipmentStyles from './EquipmentStyles';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import Strings from '../../utils/Strings';
import {SearchDimensions, FontsFamily} from '../../utils/Values';
import Search from '../workorder/search/Search';
import NotesStyles from '../notes/notesStyles';
import ColorModal from '../workorderdetails/ColorModal';
import {searchEquipmentFilter} from '../../utils/SearchUtils';
import Colors from '../../utils/Colors';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import EquipDynamicHeader from '../../components/molecules/EquipDynamicHeader';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import EquipmentCard from './components/EquipmentCard';

import EquipmentFilters from './components/filters/EquipmentFilters';
const Equipment = ({route, navigation, dynamicHeader, eqptData}) => {
  console.log('eqpts', eqptData);
  const {woId, custId} = route.params;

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
    searchEquipmentFilter(text, woListforFilter, setWorkOrderList, setSearch);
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
    setWorkOrderList(res?.WorkOrderDetails?.equipments);
    setWoListforFilter(res?.WorkOrderDetails?.equipments);
    console.log('LoggerEquipments', res?.WorkOrderDetails?.equipments);
    setWoData(res);
    setLoading(false);
  }, [woId, custId]);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };
  useEffect(() => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    setSearch('');
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails]);

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };
  const handleWOFilter = () => {};
  const hideDatePicker = () => {};

  const hadleStatus = () => {};
  return (
    <View style={EquipmentStyles.mainView}>
      {!dynamicHeader && (
        <EquipDynamicHeader
          title={'Equipment Info'}
          route={route.params}
          navigation={navigation}
          reload={''}
        />
      )}
      <EquipmentFilters
        handleWOnumberfilter={handleWOFilter}
        handleWODatefilter={hideDatePicker}
        handleStatusFilter={hadleStatus}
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
          <Loader />
        ) : (
          <View style={EquipmentStyles.mainElseView}>
            {dynamicHeader ? (
              <View>
                {eqptData?.length > 0 ? (
                  <ScrollView>
                    {eqptData.map((item, index) => (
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
                  <Text style={EquipmentStyles.noeqptTxt}>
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
                  <Text style={EquipmentStyles.noeqptTxt}>
                    {Strings.NOEQUIPMENTS}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}
        <View style={EquipmentStyles.gapView} />

        <ColorModal
          handlecolorModal={() => setColorModalVisible(false)}
          handleCloseModal={ColorModalVisible}
          navigation={navigation}
          serviceId={serviceId}
          equipmentId={equipmentId}
          workflowId={workflowId}
          onNewTagPush={''}
          handleClearAction={handleClearAction}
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
    </View>
  );
};

export default Equipment;
