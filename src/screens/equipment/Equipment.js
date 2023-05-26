import React, {useEffect} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
} from 'react-native';
import EquipmentStyles from '../../screens/equipment/EquipmentStyles';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import Colors from '../../utils/Colors';
import {IconSizes} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import ColorModal from '../workorderdetails/ColorModal';

const Equipment = ({route, navigation}) => {
  const {woId, custId} = route.params;
  const [WoData, setWoData] = React.useState(null);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(woId, user, custId);
    setWoData(res);
  }, [woId, custId]);

  useEffect(() => {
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
    <ScrollView
      style={EquipmentStyles.mainView}
      keyboardShouldPersistTaps="always">
      {WoData &&
      WoData.WorkOrderDetails &&
      WoData.WorkOrderDetails.equipments.length > 0 ? (
        <>
          <View style={EquipmentStyles.searchView}>
            <Icon
              name="search"
              size={IconSizes.SEMISMALL}
              color={Colors.black3}
            />
            <TextInput
              style={EquipmentStyles.txtInputStyle}
              placeholder={Strings.SEARCHEQUIPMENT}
            />
          </View>
          {WoData.WorkOrderDetails?.equipments?.map(item => (
            <View key={item.equipment_name}>
              <View style={EquipmentStyles.eqptMainView}>
                <View>
                  <View>
                    <Text numberOfLines={1} style={EquipmentStyles.eqptTxtView}>
                      {item.equipment_name}
                    </Text>
                  </View>
                </View>
                <View style={EquipmentStyles.srNoView}>
                  <Text style={EquipmentStyles.srNoTxt}>
                    {Strings.SERIALNUMBER} {item.serial_number}
                  </Text>
                  <TouchableOpacity onPress={() => setColorModalVisible(true)}>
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
                <Text style={EquipmentStyles.allTagsTxt}>{Strings.TAG}</Text>
                <Text style={EquipmentStyles.allTagsTxt}>{Strings.TAG}</Text>
                <Text style={EquipmentStyles.allTagsTxt}>{Strings.TAG}</Text>
                <Text style={EquipmentStyles.allTagsTxt}>{Strings.TAG}</Text>
                <Text style={EquipmentStyles.allTagsTxt}>{Strings.TAG}</Text>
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
        </>
      ) : (
        <Text style={EquipmentStyles.noeqptTxt}>{Strings.NOEQUIPMENTS}</Text>
      )}
      <ColorModal
        handlecolorModal={() => setColorModalVisible(false)}
        handleCloseModal={ColorModalVisible}
        navigation={navigation}
      />
    </ScrollView>
  );
};

export default Equipment;
