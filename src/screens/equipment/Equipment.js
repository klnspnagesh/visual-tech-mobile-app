import React, {useEffect, useState} from 'react';
import {View, Text, TouchableOpacity, ScrollView, Image} from 'react-native';
import EquipmentStyles from './EquipmentStyles';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import Strings from '../../utils/Strings';
import {SearchDimensions} from '../../utils/Values';
import Search from '../workorder/search/Search';
import NotesStyles from '../notes/notesStyles';
import ColorModal from '../workorderdetails/ColorModal';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../utils/Values';
import {searchEquipmentFilter} from '../../utils/SearchUtils';
import Colors from '../../utils/Colors';

const Equipment = ({route, navigation}) => {
  const {woId, custId} = route.params;

  const [WoData, setWoData] = useState(null);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);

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

  useEffect(() => {
    setSearch('');
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails]);

  if (!WoData) {
    return (
      <View style={EquipmentStyles.loaderView}>
        <Loader />
      </View>
    );
  }

  return (
    <View style={EquipmentStyles.mainView}>
      {loading ? (
        <Loader />
      ) : (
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
              <Text style={EquipmentStyles.headerText}>{Strings.EQUIPMENTPAGE}</Text>
            </View>
          </View>
          <View style={NotesStyles.searchTop}>
            <Search
              onChangeText={text => searchFilterFunction(text)}
              value={search}
              width={SearchDimensions.WIDTH}
              height={SearchDimensions.HEIGHT}
            />
          </View>
          {WoData && WoData.WorkOrderDetails && workOrderList.length > 0 ? (
            <ScrollView>
              {workOrderList.map(item => (
                <View>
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
                      <Text style={EquipmentStyles.srNoTxt}>
                        {Strings.SERIALNUMBER} {item.serial_number}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setColorModalVisible(true)}>
                        <View style={EquipmentStyles.tagImgView}>
                          <Text style={EquipmentStyles.tagImgTxt}>
                            {Strings.TAGS}
                          </Text>
                          <Image
                            source={require('../../assets/Images/Add_round.png')}
                            style={EquipmentStyles.addImgWhite}
                          />
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={EquipmentStyles.tagExpandedMainView}>
                    <Text style={EquipmentStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                    <Text style={EquipmentStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                    <Text style={EquipmentStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                    <Text style={EquipmentStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                    <Text style={EquipmentStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                  </View>
                  <View style={EquipmentStyles.tagExpandedImgMainView}>
                    <TouchableOpacity>
                      <Image
                        source={require('../../assets/Images/acImage.png')}
                        style={EquipmentStyles.imgStyle}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity>
                      <Image
                        source={require('../../assets/Images/acImage.png')}
                        style={EquipmentStyles.imgStyle2}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity>
                      <Image
                        source={require('../../assets/Images/acImage.png')}
                        style={EquipmentStyles.imgStyle2}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity>
                      <Image
                        source={require('../../assets/Images/acImage.png')}
                        style={EquipmentStyles.imgStyle2}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={EquipmentStyles.noeqptTxt}>
              {Strings.NOEQUIPMENTS}
            </Text>
          )}
          <View style={EquipmentStyles.gapView} />
          <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
          />
        </View>
      )}
    </View>
  );
};

export default Equipment;
