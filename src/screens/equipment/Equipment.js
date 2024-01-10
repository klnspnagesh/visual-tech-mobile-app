import React, {useEffect, useState} from 'react';
import {View, Text, TouchableOpacity, ScrollView, Image} from 'react-native';
import EquipmentStyles from './EquipmentStyles';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import Strings from '../../utils/Strings';
import {SearchDimensions, FontsFamily} from '../../utils/Values';
import Search from '../workorder/search/Search';
import NotesStyles from '../notes/notesStyles';
import ColorModal from '../workorderdetails/ColorModal';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../utils/Values';
import {searchEquipmentFilter} from '../../utils/SearchUtils';
import Colors from '../../utils/Colors';
import {WINDOWWIDTH} from '../../utils/constants';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';

const Equipment = ({route, navigation}) => {
  const {woId, custId} = route.params;

  const [WoData, setWoData] = useState(null);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');

  const searchFilterFunction = text => {
    searchEquipmentFilter(text, woListforFilter, setWorkOrderList, setSearch);
  };

  const getWorkOrdersDetails = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(woId, user, custId);
    setWorkOrderList(res?.WorkOrderDetails?.equipments);
    setWoListforFilter(res?.WorkOrderDetails?.equipments);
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

  const NavigateToImage = it => {
    setImageModalVisible(true);
    SetWoImage(it);
    setWorkOrderAttachments(workOrderList.attachments);
  };

  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;

    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }

    return chunkedArr;
  }
  return (
    <View style={EquipmentStyles.mainView}>
      <View style={EquipmentStyles.mainView}>
        <View style={NotesStyles.headerView2}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <View style={NotesStyles.arrowMargin2}>
              <Icon
                name={Strings.ARROWBACK}
                size={IconSizes.MEDIUM}
                color={Colors.shadow}
              />
            </View>
          </TouchableOpacity>

          <View style={EquipmentStyles.headerView}>
            <Text style={EquipmentStyles.headerText}>
              {Strings.EQUIPMENTPAGE}
            </Text>
          </View>
        </View>

        <View style={NotesStyles.searchTop}>
          <Search
            onChangeText={text => searchFilterFunction(text)}
            value={search}
            height={SearchDimensions.HEIGHT}
            width={(WINDOWWIDTH * 95) / 100}
            borderWidth={1}
            borderColor={Colors.searchbgColor}
            placeholder={Strings.NAME}
            inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
            borderBottomWidth={1}
            iconColor={Colors.shadowColor}
            placeholderTextColor={Colors.detailsSearch}
            isIconVisible={true}
          />
        </View>
        {loading ? (
          <Loader />
        ) : (
          <View>
            {WoData && WoData.WorkOrderDetails && workOrderList.length > 0 ? (
              <ScrollView>
                {workOrderList.map((item, index) => (
                  <View key={index}>
                    <View style={EquipmentStyles.eqptMainView}>
                      <View>
                        <View>
                          <Text
                            numberofLines={1}
                            style={EquipmentStyles.eqptTxtView}>
                            {item.equipment_name}
                          </Text>
                        </View>
                      </View>
                      <View style={EquipmentStyles.srNoView}>
                        <View style={EquipmentStyles.equipImgView2}>
                          <Text style={EquipmentStyles.srNoTxt}>
                            {Strings.SERIALNUMBER}
                          </Text>
                          <Text style={EquipmentStyles.srNoTxt}>
                            {item.serial_number}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => {
                            setColorModalVisible(true);
                            setEquipmentId(item?.alternate_equipment);
                          }}>
                          <View style={EquipmentStyles.tagImgView}>
                            <Text style={EquipmentStyles.tagImgTxt}>
                              {Strings.TAGS}
                            </Text>
                            <Image
                              source={require('../../assets/Images/addround.png')}
                              style={EquipmentStyles.addImgWhite}
                            />
                          </View>
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View>
                      <View>
                        <View style={EquipmentStyles.imagesView}>
                          <View style={EquipmentStyles.apiImage}>
                            {item?.attachments?.slice(0, 5)?.map(it => (
                              <View style={EquipmentStyles.imageLeft}>
                                <TouchableOpacity
                                  onPress={() => NavigateToImage(it)}>
                                  <Image
                                    key={it.ID}
                                    source={{uri: it.thumbnail}}
                                    style={EquipmentStyles.imageStyle}
                                  />
                                </TouchableOpacity>
                              </View>
                            ))}
                            <View>
                              {item?.attachments?.length > 5 &&
                                !imageViewExpanded && (
                                  <TouchableOpacity
                                    onPress={() => setimageViewExpanded(true)}>
                                    <Image
                                      source={require('../../assets/Images/elipsehorizontal.png')}
                                      style={EquipmentStyles.imagethreedots}
                                    />
                                  </TouchableOpacity>
                                )}
                            </View>
                          </View>
                        </View>
                      </View>
                      {imageViewExpanded && item.attachments.length > 1 && (
                        <View style={EquipmentStyles.imagetagView}>
                          {chunkArray(item.attachments.slice(6), 6).map(
                            (chunk, rowIndex) => (
                              <View
                                key={rowIndex}
                                style={EquipmentStyles.equipImg}>
                                {chunk.map(it => (
                                  <View style={EquipmentStyles.equipImgView}>
                                    <TouchableOpacity
                                      onPress={() => NavigateToImage(it)}>
                                      <Image
                                        key={it.ID}
                                        source={{uri: it.thumbnail}}
                                        style={EquipmentStyles.imageStyle}
                                      />
                                    </TouchableOpacity>
                                  </View>
                                ))}
                                {rowIndex ===
                                  chunkArray(item.attachments.slice(5), 5)
                                    .length -
                                    1 && (
                                  <TouchableOpacity>
                                    <Icon
                                      name="chevron-up-outline"
                                      size={22}
                                      color={Colors.black2}
                                      style={EquipmentStyles.iconView}
                                    />
                                  </TouchableOpacity>
                                )}
                              </View>
                            ),
                          )}
                        </View>
                      )}
                    </View>
                  </View>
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
