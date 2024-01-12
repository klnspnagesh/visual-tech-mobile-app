import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Alert,
  StyleSheet,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WoDetailsStyles} from './CustInfoStyles';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../../services/WorkOrderService';
import Loader from '../../../utils/Loader';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {CustomerProperties, STATIC_EMIAL} from '../../../utils/constants';
import {
  IconSizes,
  SearchDimensions,
  FontsFamily,
  IconNames,
  FlexProps,
  JustifyContentProps,
  FontsValues,
  alignProps,
} from '../../../utils/Values';
import Search from '../../workorder/search/Search';
import {WINDOWWIDTH} from '../../../utils/constants';
import {searchEquipmentFilter} from '../../../utils/SearchUtils';
import WorkorderList from '../../workorder/workorder/WorkorderList';
import AdditionalFields from '../../workorderdetails/AdditionalFields/AdditionalFields';
import {AdditionalFieldsFakeFios} from '../../../fakefios/response_1690976881150';
import EquipmentCard from '../../equipment/components/EquipmentCard';
import {TextInput} from 'react-native-paper';

const CustInfo = ({route, navigation, data}) => {
  console.log(data, 'totaldata');
  const [WoData, setWoData] = useState(null);
  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [EquipmentsExpanded, setEquipmentsExpanded] = React.useState(false);
  const [AdditionalFieldsExpanded, setAdditionalFieldsExpanded] =
    React.useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    React.useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = React.useState(false);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [info, setInfo] = React.useState('');
  const [contact, setContact] = React.useState('');
  const [previousWorkordersCust, setPreviousWorkordersCust] =
    React.useState('');
  const [CustomerEquipments, setCustomerEquipments] = React.useState('');
  const [additionalFields, setAdditionalFields] = React.useState(false);
  const [userId, setuserId] = React.useState('');

  const funExpand = item => {
    switch (item) {
      case Strings.WODETAILSDETAILS:
        setDetailsExpanded(!DetailsExpanded);
        break;
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      case Strings.WODETAILSEQUIPMENTS:
        setEquipmentsExpanded(!EquipmentsExpanded);
        break;
      case Strings.WODETAILSCOMMUNICATIONS:
        setCommunicationsExpanded(!CommunicationsExpanded);
        break;
      case 'Additional Fields':
        setAdditionalFields(!additionalFields);
        break;
      case Strings.WODETAILSTECHNICIANS:
        setTechniciansExpanded(!TechniciansExpanded);
        break;

      default:
        break;
    }
  };

  const searchFilterFunction = text => {
    searchEquipmentFilter(
      text,
      woListforFilter,
      setCustomerEquipments,
      setSearch,
    );
  };

  // const getWorkOrdersDetails = React.useCallback(async () => {
  //   setLoading(true);
  //   const user = await getUserFromStorageAsync(Strings.EMPID);
  //   setuserId(user);
  //   const res = await getWorkorderDetailsasync(1752, user, 63);
  //   setWorkOrderList(res?.WorkOrderDetails?.equipments);
  //   setWoListforFilter(res?.WorkOrderDetails?.equipments);
  //   setWoData(res);
  //   setLoading(false);
  // }, []);

  const getCustomerWoList = React.useCallback(async () => {
    // setLoading(true);
    setInfo(data);
    setContact(data?.contact);
    setPreviousWorkordersCust(data?.previous_workorders_cust);
    setCustomerEquipments(data?.Equipments);
    setWoListforFilter(data?.Equipments);
    // setLoading(false);
  }, [data]);

  React.useEffect(() => {
    setSearch('');
    // getWorkOrdersDetails();
    getCustomerWoList();
  }, [getCustomerWoList]);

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

  // if (!WoData) {
  //   return (
  //     <View style={WoDetailsStyles.loaderView}>
  //       <Loader />
  //     </View>
  //   );
  // }

  const openEmailApp = () => {
    const email = STATIC_EMIAL;
    Linking.openURL(email)
      .then(() => {})
      .catch(err => {
        Alert.alert(err);
      });
  };

  return (
    <ScrollView style={WoDetailsStyles.mainView}>
      {/* {loading ? (
        <View style={WoDetailsStyles.loaderStyle}>
          <Loader />
        </View>
      ) : ( */}
      <View>
        <Collapse
          isExpanded={!DetailsExpanded}
          onToggle={isExpanded => setDetailsExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(Strings.WODETAILSDETAILS)}
              style={WoDetailsStyles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.contactView}>
                  <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                    <Image
                      source={require('../../../assets/Images/customer.png')}
                      style={WoDetailsStyles.custImgView}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      Contacts
                    </Text>
                    <Icon
                      name={
                        !DetailsExpanded
                          ? Strings.CHEVRONUPOUTLINE
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.topView}
                    />
                  </View>
                  <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                    <Icon
                      name={'add'}
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Icon
                      name={'pencil'}
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.pencilIconView}
                    />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            <View>
              <View style={WoDetailsStyles.flexDirRow}>
                <View style={WoDetailsStyles.flexDirRow1}>
                  <View style={WoDetailsStyles.technicianView}>
                    <Image
                      source={require('../../../assets/Images/customerImg.png')}
                      style={WoDetailsStyles.marginView5}
                    />
                  </View>
                  <View style={{}}>
                    <Text numberOfLines={1} style={WoDetailsStyles.techNameTxt}>
                      {contact?.name}
                    </Text>
                    {contact?.type === CustomerProperties.PRIMARY && (
                      <Text
                        style={[
                          WoDetailsStyles.techdescTxt,
                          {fontFamily: FontsFamily.SOFIAPROBOLD},
                        ]}>
                        {Strings.PRIMARYCONTACT}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={WoDetailsStyles.callimg}>
                  <TouchableOpacity
                    onPress={() => {
                      Linking.openURL(`tel:${info.telephone}`);
                    }}>
                    <Icon
                      name={IconNames.CALL}
                      style={WoDetailsStyles.callIconView}
                      size={IconSizes.VERYSMALL}
                      color={Colors.black}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity>
                    <Icon
                      name={IconNames.VIDEOCAMS}
                      style={WoDetailsStyles.callIconView}
                      size={IconSizes.SMALL}
                      color={Colors.black}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={openEmailApp}>
                    <Icon
                      name={IconNames.MAIL}
                      style={WoDetailsStyles.callIconView}
                      size={IconSizes.SMALL}
                      color={Colors.black}
                    />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={WoDetailsStyles.flexAdd}>
                <View>
                  <Text
                    style={[
                      WoDetailsStyles.techdescTxt,
                      {fontFamily: FontsFamily.SOFIAPROBOLD},
                    ]}>
                    {Strings.PHNUMBER}
                  </Text>
                </View>

                <View>
                  <Text style={[WoDetailsStyles.techdescTxt]}>
                    {contact?.telephone}
                  </Text>
                </View>
              </View>
              <View style={WoDetailsStyles.flexAdd}>
                <View>
                  <Text
                    style={[
                      WoDetailsStyles.techdescTxt,
                      {fontFamily: FontsFamily.SOFIAPROBOLD},
                    ]}>
                    {Strings.EMAILADDRESS}
                  </Text>
                </View>

                <View style={WoDetailsStyles.text9}>
                  <Text
                    numberOfLines={1}
                    style={[WoDetailsStyles.techdescTxt, {}]}>
                    {contact?.email}
                  </Text>
                </View>
              </View>
            </View>
          </CollapseBody>
        </Collapse>

        <Collapse
          isExpanded={!NotesExpanded}
          onToggle={isExpanded => setNotesExpanded(isExpanded)}>
          <CollapseHeader>
            <View style={WoDetailsStyles.notes}>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSNOTES)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Image
                      source={require('../../../assets/Images/breifcase.png')}
                      style={WoDetailsStyles.woimage}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      Work Orders ({previousWorkordersCust?.length ?? 0})
                    </Text>
                    <Icon
                      name={
                        !NotesExpanded
                          ? Strings.CHEVRONUPOUTLINE
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                  </View>
                  <View style={WoDetailsStyles.forwardArrow}>
                    <Image
                      source={require('../../../assets/Images/ForwardArrow.png')}
                      style={WoDetailsStyles.forwardarrowtop}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          </CollapseHeader>
          <CollapseBody>
            {/* {loading === false ? ( */}
            <WorkorderList
              workorderList={previousWorkordersCust}
              params={route.params}
              navigation={navigation}
            />
            {/* ) : (
              <Loader />
            )} */}
          </CollapseBody>
        </Collapse>

        <Collapse
          isExpanded={!EquipmentsExpanded}
          onToggle={isExpanded => setEquipmentsExpanded(isExpanded)}>
          <CollapseHeader>
            <View style={WoDetailsStyles.notes}>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSEQUIPMENTS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Image
                      source={require('../../../assets/Images/Vector.png')}
                      style={WoDetailsStyles.vector}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      Equipment ({CustomerEquipments?.length})
                    </Text>
                    <Icon
                      name={
                        !EquipmentsExpanded
                          ? Strings.CHEVRONUPOUTLINE
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.eqptIcon}
                    />
                  </View>

                  <View style={WoDetailsStyles.forwardArrow}>
                    <Image
                      source={require('../../../assets/Images/ForwardArrow.png')}
                      style={WoDetailsStyles.forwardarrowtop}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          </CollapseHeader>
          <CollapseBody>
            <View>
              <Search
                onChangeText={text => searchFilterFunction(text)}
                value={search}
                placeholder={'Search Equipment'}
                placeholderTextColor={Colors.detailsSearch}
                width={(WINDOWWIDTH * 95) / 100}
                height={SearchDimensions.HEIGHT}
                backgroundColor={Colors.searchbgColor}
                inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                borderBottomWidth={2}
                borderBottomColor={Colors.shadowColor}
                isIconVisible={true}
                iconColor={Colors.iconColor}
              />
            </View>
            {CustomerEquipments?.length > 0 ? (
              <View>
                {CustomerEquipments?.map((item, index) => (
                  <>
                    <EquipmentCard
                      key={index}
                      item={item}
                      index={index}
                      woViewExpanded
                      navigation={navigation}
                      woId={route?.params?.sono}
                      uId={userId}
                      route={route}
                    />
                  </>
                ))}
              </View>
            ) : (
              <Text style={WoDetailsStyles.noeqptTxt}>
                {Strings.NOEQUIPMENTS}
              </Text>
            )}
          </CollapseBody>
        </Collapse>

        <Collapse
          isExpanded={!additionalFields}
          onToggle={isExpanded => setAdditionalFields(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(Strings.ADDITIONAL_FIELDS)}
              style={WoDetailsStyles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.iconTxtView}>
                  <Image
                    source={require('../../../assets/Images/Info.png')}
                    style={WoDetailsStyles.vector}
                  />
                  <Text style={WoDetailsStyles.headerTextStyle}>
                    Additional Fields
                  </Text>
                  <Icon
                    name={
                      !additionalFields
                        ? Strings.ARROWUP
                        : Strings.CHEVRONDOWNOUTLINE
                    }
                    size={IconSizes.VERYSMALL}
                    color={Colors.shadow}
                    style={WoDetailsStyles.eqptIcon}
                  />
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>

          <CollapseBody>
            <View style={WoDetailsStyles.addfieldView}>
              <View style={{justifyContent: 'center'}}>
                <Text>Additional Field 1</Text>
              </View>
              <View>
                <Text style={WoDetailsStyles.addFieldTxt}>
                  {info?.extra_field_1}
                </Text>
              </View>
            </View>
          </CollapseBody>
        </Collapse>

        <Collapse
          isExpanded={!CommunicationsExpanded}
          onToggle={isExpanded => setCommunicationsExpanded(isExpanded)}>
          <CollapseHeader>
            <View style={WoDetailsStyles.notes}>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSCOMMUNICATIONS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Image
                      source={require('../../../assets/Images/ChatsImg.png')}
                      style={WoDetailsStyles.chatImg}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.COMMUNICATION}
                    </Text>
                    <Icon
                      name={
                        !CommunicationsExpanded
                          ? Strings.CHEVRONUPOUTLINE
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.eqptIcon}
                    />
                  </View>

                  <View style={WoDetailsStyles.forwardArrow}>
                    <Image
                      source={require('../../../assets/Images/ForwardArrow.png')}
                      style={WoDetailsStyles.forwardarrowtop}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          </CollapseHeader>
        </Collapse>
      </View>
      {/* )} */}
    </ScrollView>
  );
};
const styles = StyleSheet.create({
  addFieldsText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.MEDIUM,
    color: Colors.shadow,
    paddingLeft: 6,
  },
  addFieldsView: {marginTop: 2, flexDirection: FlexProps.DIRECTIONROW},
  iconStyle: {marginTop: 4, marginRight: 7},
  mainView: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
});
export default CustInfo;
