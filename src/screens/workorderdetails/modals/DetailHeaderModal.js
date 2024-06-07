import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import {DetailModalStyles} from './DetailModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AttachmentDimensions,
  FontWeight,
  FontsFamily,
  IconNames,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  ModalPositions,
  alignProps,
  increaseIconSize,
} from '../../../utils/Values';
import CustomerModal from '../../workorder/modals/customermodal/CustomerModal';
import {shareFun} from '../../../services/WorkOrderService';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {TAGSEARCH, SUPPORT_CHATS, Status} from '../../../utils/constants';
import MediaAddModal from './MediaAddModal';

import CustomIcon from '../../../components/atoms/CustomIcon';
import WoStatusUpdateModal from '../../workflow/WorkFlowModals/WoStatusUpdateModal';
import {useFontSize} from '../../../components/FontSizeContext';
import AttachPickerModal from '../../workflow/WorkFlowModals/AttachPickerModal';
const GlobalSearchIcon = '../../../assets/Images/GlobalSearch.png';

const DetailHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
  isFocused,
  isSearch,
  handleNewStatusPush,
  title,
}) => {
  console.log(route, 'line674676');
  const {fontSize, iconSize} = useFontSize();
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [custName, setCustName] = React.useState('');
  const [custId, setCustId] = React.useState('');
  const [custDesc, setCustDesc] = React.useState('');
  const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] =
    React.useState(false);
  const [addMediaModalVisible, setaddMediaModalVisible] = React.useState(false);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [attachpickerRoute, setattachpickerRoute] = React.useState({});
  // Convert route into item
  const item = {
    id: route?.sono,
    Customer: {id: route?.custNo},
  };

  const handleUpdateStatus = () => {
    setWorkFlowStatusModalVisible();
    handleWorkFlowHeaderModal();
  };

  const handleAttachModal = () => {
    // Alert.alert('clicked');
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
    // item;
  };
  const handleAddMediaModal = () => {
    setaddMediaModalVisible();
    handleWorkFlowHeaderModal();
  };
  React.useEffect(() => {
    setattachpickerRoute(route);
  }, [route]);
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleWorkflowHeaderCloseModal}>
        <TouchableOpacity
          onPress={handleWorkFlowHeaderModal}
          style={DetailModalStyles.wfHeadermodalfirst}>
          <View style={DetailModalStyles.wfHeadercenteredView}>
            <TouchableWithoutFeedback
              style={DetailModalStyles.wfHeadermodalView}>
              <View style={DetailModalStyles.wfHeadermodalView}>
                {route?.jobStatus === Status.COMPLETED ? (
                  <View style={DetailModalStyles.headerModal}>
                    <Image
                      source={require('../../../assets/Images/update.png')}
                      style={styles.updateImage(iconSize)}
                    />
                    <Text style={DetailModalStyles.sharetxt(fontSize)}>
                      Update Status
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity onPress={handleUpdateStatus}>
                    <View style={DetailModalStyles.headerModal}>
                      <Image
                        source={require('../../../assets/Images/update.png')}
                        style={styles.updateImage(iconSize)}
                      />
                      <Text style={DetailModalStyles.sharetxt(fontSize)}>
                        Update Status
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* {route?.custNo === undefined || route?.custNo === 0 ? (
                  <TouchableOpacity>
                    <View style={DetailModalStyles.headerModal}>
                      <Icon
                        name={IconNames.PERSON}
                        size={IconSizes.SEMISMALL}
                        style={DetailModalStyles.woheadericon}
                      />
                      <Text style={DetailModalStyles.sharetxt}>Contact</Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => {
                      setCustomerModalVisible(true);
                      setCustName(route?.customerName);
                      setCustDesc(route?.customerDesc);
                      setCustId(route?.custNo);
                    }}>
                    <View style={DetailModalStyles.headerModal}>
                      <Icon
                        name={IconNames.PERSON}
                        size={IconSizes.SEMISMALL}
                        style={DetailModalStyles.woheadericon}
                      />
                      <Text style={DetailModalStyles.sharetxt}>Contact</Text>
                    </View>
                  </TouchableOpacity>
                )} */}

                <View style={DetailModalStyles.headerModal}>
                  <TouchableOpacity
                    onPress={() => shareFun(item)}
                    style={DetailModalStyles.headerModal}>
                    <Icon
                      name={IconNames.SHARESOCIAL}
                      size={increaseIconSize(IconSizes.SMALL, iconSize)}
                      style={DetailModalStyles.addIcon}
                    />
                    <Text style={DetailModalStyles.sharetxt(fontSize)}>
                      Share
                    </Text>
                  </TouchableOpacity>
                </View>
                {title === 'Media Center' ? (
                  <View style={DetailModalStyles.headerModal}>
                    <TouchableOpacity
                      // onPress={() => shareFun(item)}
                      // onPress={handleAddMediaModal}
                      onPress={handleAttachModal}
                      style={DetailModalStyles.headerModal}>
                      <Icon
                        name={IconNames.Add}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        style={DetailModalStyles.addIcon}
                      />
                      <Text style={DetailModalStyles.sharetxt(fontSize)}>
                        Add Media
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  ''
                )}
                <TouchableOpacity
                  onPress={() => {
                    SubNavigation({
                      to: TAGSEARCH,
                      params: {route, ...{isSearch: isSearch}},
                      navigation: navigation,
                    });
                  }}>
                  <View style={DetailModalStyles.headerModal}>
                    <CustomIcon
                      imageUrl={require(GlobalSearchIcon)}
                      imageStyle={styles.settingsIcon(iconSize)}
                    />
                    <Text style={DetailModalStyles.sharetxt(fontSize)}>
                      Search
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
      {/* <CustomerModal
        props={() => setCustomerModalVisible(false)}
        props3={CustomerModalVisible}
        customerName={custName}
        customerdesc={custDesc}
        custNo={custId}
        navigation={navigation}
      /> */}
      <WoStatusUpdateModal
        modalVisible={workFlowStatusModalVisible}
        handleModal={() => setWorkFlowStatusModalVisible(false)}
        navigation={navigation}
        status={route?.jobStatus}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
        handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
      />
      <MediaAddModal
        mediamodalVisible={addMediaModalVisible}
        handleCloseModal={() => setaddMediaModalVisible(false)}
        navigation={navigation}
        // status={route?.jobStatus}
        // sono={route?.sono}
        // handleNewStatusPush={handleNewStatusPush}
        // handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
      />
      {/* <AttachPickerModal
        handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
        handleAttachPickerCloseModal={selectedDocPickerModalVisible}
        navigation={navigation}
        route={attachpickerRoute}
        // selectedStep={item}
        // handleimg={handleimgChange}
        // handleNextPageNavigation={handleTakeaPhoto}
        // handleVideoPageNavigation={handleTakeaVideo}
      /> */}
    </View>
  );
};
export default DetailHeaderModal;

const styles = StyleSheet.create({
  updateImage: iconSize => ({
    // marginTop: 10,
    marginLeft: 3,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  iconStyle: {
    width: '10%',
    justifyContent: JustifyContentProps.FLEXEND,
  },
  headerTextStyle: (textColor, textSize) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: LettersSpacing.NORMAL,
  }),
  headerVTStyle: {
    width: '85%',
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXEND,
  },
  settingsIcon: iconSize => ({
    marginLeft: 7,
    // marginTop:10,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
});
