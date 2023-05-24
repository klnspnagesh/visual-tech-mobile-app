import {
  Text,
  TouchableOpacity,
  Linking,
  View,
  Image,
  TouchableHighlight,
} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Workorderstyles from './WorkorderStyles';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {shareFun} from '../../../services/WorkOrderService';
import {
  Status,
  TOP_TABS_NAVIGATION,
  EQUIPMENT,
  LIBRARY,
} from '../../../utils/constants';
import CustomText from '../../../components/atoms/CustomText';
import Colors from '../../../utils/Colors';
import {WoListImageModal} from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import CustomerModal from '../../workorder/modals/customermodal/CustomerModal';
import Strings from '../../../utils/Strings';
import {IconSizes} from '../../../utils/Values';

const WoList = ({item, navigation}) => {
  const [woViewExpanded, setwoViewExpanded] = React.useState(true);
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [custName, setCustName] = React.useState('');
  const [CustDesc, setCustDesc] = React.useState('');
  const [WoImage,SetWoImage] = React.useState('');

  const statusStyles = () => {
    if (item.status === Status.COMPLETED) {
      return Workorderstyles.statusCompleted;
    } else if (item.status === Status.IN_PROGRESS) {
      return Workorderstyles.statusInProgress;
    } else if (item.status === Status.TO_DO) {
      return Workorderstyles.statusToDo;
    } else {
      return Workorderstyles.statusHold;
    }
  };
  const statusTxtStyle = () => {
    if (item.status === Status.COMPLETED) {
      return Workorderstyles.statusCompletedtxt;
    } else if (item.status === Status.IN_PROGRESS) {
      return Workorderstyles.statusInProgresstxt;
    } else if (item.status === Status.TO_DO) {
      return Workorderstyles.statusToDotxt;
    } else {
      return Workorderstyles.statusHoldtxt;
    }
  };


  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={() => {
          SubNavigation({
            to: TOP_TABS_NAVIGATION,
            params: {
              sono: item.id,
              custNo: item.Customer.id,
              customerName: item.Customer.name,
              jobStatus: item.status,
            },
            navigation: navigation,
          });
        }}>
        <View key={item.id}>
          <View>
            <View style={Workorderstyles.woCustNameMainView}>
              <View style={Workorderstyles.iconandWoNameView}>
                <TouchableOpacity
                  onPress={() => setwoViewExpanded(!woViewExpanded)}>
                  <View>
                    <Icon
                      name={
                        woViewExpanded === true
                          ? 'chevron-down-outline'
                          : 'chevron-forward-outline'
                      }
                      size={22}
                      color={Colors.black2}
                    />
                  </View>
                </TouchableOpacity>
                <View>
                  <CustomText
                    txtStyle={Workorderstyles.woNameText}
                    text={Strings.workOrderName + item.id}
                  />
                </View>
              </View>
              <View style={Workorderstyles.custView}>
                <Text numberOfLines={1} style={Workorderstyles.customerText}>
                  {item.Customer.name}
                </Text>
              </View>
            </View>

            <View style={Workorderstyles.statusMainView}>
              <View style={statusStyles()}>
                <CustomText
                  txtStyle={statusTxtStyle()}
                  text={item.status.toUpperCase()}
                />
              </View>
              <View style={Workorderstyles.reqDateView}>
                <CustomText
                  txtStyle={Workorderstyles.reqDate}
                  text={moment(item.request_date).format('MM/DD/YYYY')}
                />
                {item.Customer.id === undefined || item.Customer.id === 0 ? (
                  <TouchableOpacity>
                    <Icon
                      name="person"
                      size={IconSizes.VERYSMALL}
                      color={Colors.black4}
                      style={Workorderstyles.iconsStyle}
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => {
                      setCustomerModalVisible(true);
                      setCustName(item.Customer.name);
                      setCustDesc(item.description);
                    }}>
                    <Icon
                      name="person"
                      size={IconSizes.VERYSMALL}
                      color={Colors.black2}
                      style={Workorderstyles.iconsStyle}
                    />
                  </TouchableOpacity>
                )}
                {(Strings.LATITUDE in item.Customer &&
                  Strings.LONGITUDE in item.Customer) ||
                (item.Customer.latitude !== undefined &&
                  item.Customer.longitude !== undefined) ||
                (item.Customer.latitude !== '' &&
                  item.Customer.longitude !== '') ? (
                  <TouchableOpacity
                    onPress={() =>
                      Linking.openURL(
                        `google.navigation:q=${item.Customer.latitude}+${item.Customer.longitude}`,
                      )
                    }>
                    <Icon
                      name="location"
                      size={IconSizes.VERYSMALL}
                      color={Colors.black2}
                      style={Workorderstyles.iconsStyle}
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity>
                    <Icon
                      name="location"
                      size={IconSizes.VERYSMALL}
                      color={Colors.black4}
                      style={Workorderstyles.iconsStyle}
                    />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => shareFun(item)}>
                  <Icon
                    name="share-social"
                    size={IconSizes.VERYSMALL}
                    color={Colors.black2}
                    style={Workorderstyles.iconsStyle}
                  />
                </TouchableOpacity>
              </View>
            </View>
            {woViewExpanded === true && (
              <View>
                <View style={Workorderstyles.tagsMainView}>
                  <View style={Workorderstyles.tag1View}>
                    <CustomText
                      txtStyle={Workorderstyles.tagText}
                      text="TAG 1"
                    />
                  </View>
                  <View style={Workorderstyles.tag2View}>
                    <CustomText
                      txtStyle={Workorderstyles.tagText}
                      text="TAG 2"
                    />
                  </View>
                  <View style={Workorderstyles.tag2View}>
                    <CustomText
                      txtStyle={Workorderstyles.tagText}
                      text="TAG 3"
                    />
                  </View>

                  <View style={Workorderstyles.tag2View}>
                    <CustomText
                      txtStyle={Workorderstyles.tagText}
                      text="TAG 4"
                    />
                  </View>

                  <View style={Workorderstyles.tag2View}>
                    <CustomText
                      txtStyle={Workorderstyles.tagText}
                      text="TAG 5"
                    />
                  </View>
                  {tagViewExpanded === true ? (
                    ''
                  ) : (
                    <TouchableOpacity
                      onPress={() => settagViewExpanded(!tagViewExpanded)}>
                      <Image
                        source={require('../../../assets/Images/3dots.png')}
                        style={Workorderstyles.threedots}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                {tagViewExpanded === true && (
                  <View>
                    <View style={Workorderstyles.tagsMainView}>
                      <View style={Workorderstyles.tag1View}>
                        <CustomText
                          txtStyle={Workorderstyles.tagText}
                          text="TAG 6"
                        />
                      </View>
                      <View style={Workorderstyles.tag2View}>
                        <CustomText
                          txtStyle={Workorderstyles.tagText}
                          text="TAG 7"
                        />
                      </View>
                      <View style={Workorderstyles.tag2View}>
                        <CustomText
                          txtStyle={Workorderstyles.tagText}
                          text="TAG 8"
                        />
                      </View>

                      <View style={Workorderstyles.tag2View}>
                        <CustomText
                          txtStyle={Workorderstyles.tagText}
                          text="TAG 9"
                        />
                      </View>
                      <TouchableOpacity
                        onPress={() => settagViewExpanded(!tagViewExpanded)}>
                        <Icon
                          name="chevron-up-outline"
                          size={22}
                          color={Colors.black2}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <View style={Workorderstyles.woEquipLibMainView}>
                  <TouchableOpacity
                    onPress={() => {
                      SubNavigation({
                        to: TOP_TABS_NAVIGATION,
                        params: {
                          sono: item.id,
                          custNo: item.Customer.id,
                          customerName: item.Customer.name,
                          jobStatus: item.status,
                        },
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <Image
                        source={require('../../../assets/Images/wrench.png')}
                        style={Workorderstyles.wrenchIconstyle}
                      />

                      <CustomText
                        txtStyle={Workorderstyles.WoEquipLibText}
                        text={Strings.workFlow}
                      />
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      SubNavigation({
                        to: EQUIPMENT,
                        params: '',
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <Image
                        source={require('../../../assets/Images/Vector.png')}
                        style={Workorderstyles.eqptIconStyle}
                      />
                      <View>
                        <CustomText
                          txtStyle={Workorderstyles.WoEquipLibText}
                          text="Equipments"
                        />
                      </View>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      SubNavigation({
                        to: LIBRARY,
                        params: '',
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <Image
                        source={require('../../../assets/Images/Library.png')}
                        style={Workorderstyles.libraryIcon}
                      />

                      <CustomText
                        txtStyle={Workorderstyles.WoEquipLibText}
                        text={Strings.library}
                      />
                    </View>
                  </TouchableOpacity>
                </View>

                <View style={Workorderstyles.descriptionView}>
                  {item.description.length > 0 ? (
                    <CustomText
                      txtStyle={Workorderstyles.descTextView}
                      text={item.description}
                    />
                  ) : (
                    <CustomText
                      txtStyle={Workorderstyles.descTextView}
                      text={Strings.custdescription}
                    />
                  )}
                </View>

                <View style={Workorderstyles.imagesView}>
                  <View style={Workorderstyles.apiImage}>
                    {item.attachments.length > 0 ? (
                      item.attachments.map(it => (
                        <View style={Workorderstyles.imageLeft}>
                          <TouchableOpacity onPress={() => {setImageModalVisible(true); SetWoImage(it.thumbnail);}}>
                            <Image
                              key={it.ID}
                              source={{uri: it.thumbnail}}
                              style={Workorderstyles.imageStyle}
                            />
                          </TouchableOpacity>
                        </View>
                      ))
                    ) : (
                      <View style={Workorderstyles.imageLeft}>
                        <TouchableOpacity>
                        <Image
                          source={require('../../../assets/Images/noimage.jpg')}
                          style={Workorderstyles.imageStyle}
                        />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
                <View style={Workorderstyles.bottomView} />
              </View>
            )}
          </View>
        </View>
      </TouchableHighlight>

      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        img={WoImage}
      />
      <CustomerModal
        props={() => setCustomerModalVisible(false)}
        props3={CustomerModalVisible}
        customerName={custName}
        customerdesc={CustDesc}
      />
    </View>
  );
};

export default WoList;
