import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import {DetailModalStyles} from './DetailModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AttachmentDimensions,
  FontsFamily,
  IconNames,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  ModalPositions,
  alignProps,
} from '../../../utils/Values';
import CustomerModal from '../../workorder/modals/customermodal/CustomerModal';
import {shareFun} from '../../../services/WorkOrderService';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {TAGSEARCH, SUPPORT_CHATS} from '../../../utils/constants';

import CustomIcon from '../../../components/atoms/CustomIcon';
const GlobalSearchIcon = '../../../assets/Images/GlobalSearch.png';

const DetailHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
  isFocused,
  isSearch,
}) => {
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [custName, setCustName] = React.useState('');
  const [custId, setCustId] = React.useState('');
  const [custDesc, setCustDesc] = React.useState('');
  // Convert route into item
  const item = {
    id: route?.sono,
    Customer: {id: route?.custNo},
  };
  React.useEffect(() => {
    setCustomerModalVisible(false);
  }, [isFocused]);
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
                <TouchableOpacity
                  onPress={() => {
                    SubNavigation({
                      to: SUPPORT_CHATS,
                      params: '',
                      navigation: navigation,
                    });
                  }}>
                  <View style={DetailModalStyles.headerModal}>
                    <Icon
                      name={IconNames.MDCHATBUBBLEELLIPSES}
                      size={IconSizes.SEMISMALL}
                      style={DetailModalStyles.woheadericon}
                    />
                    <Text style={DetailModalStyles.sharetxt}>Chats</Text>
                  </View>
                </TouchableOpacity>

                {route?.custNo === undefined || route?.custNo === 0 ? (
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
                )}

                <View style={DetailModalStyles.headerModal}>
                  <TouchableOpacity
                    onPress={() => shareFun(item)}
                    style={DetailModalStyles.headerModal}>
                    <Icon
                      name={IconNames.SHARESOCIAL}
                      size={IconSizes.SMALL}
                      style={DetailModalStyles.addIcon}
                    />
                    <Text style={DetailModalStyles.sharetxt}>Share</Text>
                  </TouchableOpacity>
                </View>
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
                      imageStyle={styles.settingsIcon(
                        IconSizes.SMALL,
                        IconSizes.SMALL,
                      )}
                    />
                    <Text style={DetailModalStyles.sharetxt}>Search</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
      <CustomerModal
        props={() => setCustomerModalVisible(false)}
        props3={CustomerModalVisible}
        customerName={custName}
        customerdesc={custDesc}
        custNo={custId}
        navigation={navigation}
      />
    </View>
  );
};
export default DetailHeaderModal;

const styles = StyleSheet.create({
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
  settingsIcon: (IconWidth, IconHeight) => ({
    marginLeft: 7,
    // marginTop:10,
    width: IconWidth,
    height: IconHeight,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
});
