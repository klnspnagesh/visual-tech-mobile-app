import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  ModalPositions,
  IconSizes,
  AttachmentDimensions,
  FontsFamily,
  FontWeight,
} from '../../../utils/Values';
import {ToggleSwitchStyles} from '../ToggleSwitchStyles';
import AddWorkFlowModal from './AddWorkFlowModal';
import {shareFun} from '../../../services/WorkOrderService';
import {Status, TAGSEARCH} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import CustomIcon from '../../../components/atoms/CustomIcon';
import WoStatusUpdateModal from './WoStatusUpdateModal';
import {EventRegister} from 'react-native-event-listeners';
import {saveUserInLocalStorageAsync} from '../../../services/LocalStorage';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
const GlobalSearchIcon = '../../../assets/Images/GlobalSearch.png';

const WorkFlowHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
  status,
  sono,
  handleNewStatusPush,
  EsLintIssues,
  title,
}) => {
  const JobStatusValue = status;
  const item = {
    id: route?.sono,
    Customer: {id: route?.custNo},
  };
  // const [AddWorkFlowModalVisible, SetAddWorkFlowModalVisible] =
  //   React.useState(false);
  const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] =
    React.useState(false);
  const [enableInstructions, setenableInstructions] = React.useState(false);
  const [showOpenSteps, setShowOpenSteps] = React.useState(false);
  EsLintIssues && handleClick;
  const handleClick = () => {
    // SetAddWorkFlowModalVisible(true);
    handleWorkFlowHeaderModal();
  };

  const handleUpdateStatus = () => {
    setWorkFlowStatusModalVisible();
    handleWorkFlowHeaderModal();
  };
  const handleShowInst = async () => {
    EventRegister.emit('SHOW_INSTUCTIONS', true);
    setenableInstructions(!enableInstructions);
  };

  const handleShowOpenSteps = async () => {
    setShowOpenSteps(!showOpenSteps);
    EventRegister.emit('SHOW_OPEN_STEPS', showOpenSteps);
    handleWorkFlowHeaderModal();
  };

  React.useEffect(() => {
    if (title === Strings.MEDIACENTER2) {
      setShowOpenSteps(false);
      setenableInstructions(false);
    }
    if (title === Strings.WODETAIL) {
      setShowOpenSteps(false);
      setenableInstructions(false);
    }
  }, [title]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleWorkflowHeaderCloseModal}>
        <TouchableOpacity
          onPress={handleWorkFlowHeaderModal}
          style={ToggleSwitchStyles.wfHeadermodalfirst}>
          <View style={ToggleSwitchStyles.wfHeadercenteredView}>
            <TouchableWithoutFeedback
              style={ToggleSwitchStyles.wfHeadermodalView}>
              <View style={ToggleSwitchStyles.wfHeadermodalView}>
                <View
                  pointerEvents={
                    JobStatusValue === Status.COMPLETED ? 'none' : 'auto'
                  }>
                  <TouchableOpacity onPress={handleUpdateStatus}>
                    <View style={ToggleSwitchStyles.headerModal}>
                      <Image
                        source={require('../../../assets/Images/update.png')}
                        style={styles.updateStatusImg(
                          JobStatusValue === Status.COMPLETED,
                        )}
                      />
                      <Text
                        style={
                          JobStatusValue === Status.COMPLETED
                            ? ToggleSwitchStyles.sharetxtNext
                            : ToggleSwitchStyles.sharetxt
                        }>
                        Update Status
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                <View
                  style={ToggleSwitchStyles.headerModal}
                  pointerEvents={
                    JobStatusValue === Status.COMPLETED ? 'none' : 'auto'
                  }>
                  <TouchableOpacity
                    style={ToggleSwitchStyles.headerModal}
                    onPress={() => handleShowInst()}>
                    <CustomIcon
                      imageUrl={require('../../../assets/Images/toggle-inst.png')}
                      imageStyle={styles.toggleInstImg}
                    />

                    <Text style={styles.toggleInstTxt}>
                      {enableInstructions
                        ? 'Enable Instructions'
                        : 'Disable Instructions'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View
                  style={ToggleSwitchStyles.headerModal}
                  pointerEvents={
                    JobStatusValue === Status.COMPLETED ? 'none' : 'auto'
                  }>
                  <TouchableOpacity
                    style={ToggleSwitchStyles.headerModal}
                    onPress={() => handleShowOpenSteps()}>
                    <CustomIcon
                      imageUrl={require('../../../assets/Images/show-steps.png')}
                      imageStyle={styles.showOpenStepsImg}
                    />
                    <Text style={styles.showOpenStepsTxt}>
                      {!showOpenSteps ? 'Show Open Steps' : 'Show All Steps'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={() => shareFun(item)}>
                  <View style={ToggleSwitchStyles.headerModal}>
                    <Icon
                      name={'share-social'}
                      size={IconSizes.SEMISMALL}
                      style={ToggleSwitchStyles.woheadericon}
                    />

                    <Text style={styles.shareText}>Share</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    handleWorkFlowHeaderModal();
                    SubNavigation({
                      to: TAGSEARCH,
                      params: {action: true, isSearch: true},
                      navigation: navigation,
                    });
                  }}>
                  <View style={ToggleSwitchStyles.headerModal}>
                    <CustomIcon
                      imageUrl={require(GlobalSearchIcon)}
                      imageStyle={styles.globalSearchIcon}
                    />
                    <Text style={ToggleSwitchStyles.sharetxt}>Search</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
      <WoStatusUpdateModal
        modalVisible={workFlowStatusModalVisible}
        handleModal={() => setWorkFlowStatusModalVisible(false)}
        navigation={navigation}
        status={route?.jobStatus}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
        handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
      />
      {/* <AddWorkFlowModal
        handleAddWorkFlowModal={() => SetAddWorkFlowModalVisible(false)}
        handleAddWorkFlowCloseModal={AddWorkFlowModalVisible}
        handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
        navigation={navigation}
        route={route}
      /> */}
    </View>
  );
};
export default WorkFlowHeaderModal;

const styles = StyleSheet.create({
  globalSearchIcon: {
    marginTop: 2,
    marginLeft: 5,
    width: 18,
    height: 18,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  shareText: {
    // marginTop: 10,
    fontSize: 14,
    marginLeft: 7,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,
  },
  showOpenStepsTxt: {
    // marginTop: 10,
    fontSize: 14,
    marginLeft: 7,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,
  },
  showOpenStepsImg: {
    // marginTop: 10,
    marginLeft: 4,
    width: 18,
    height: 18,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  toggleInstTxt: {
    // marginTop: 10,
    fontSize: 14,
    marginLeft: 7,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,
  },
  toggleInstImg: {
    // marginTop: 10,
    marginLeft: 5,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  updateStatusImg: val => ({
    // marginTop: 10,
    marginLeft: 3,
    width: 20,
    height: 20,
    resizeMode: AttachmentDimensions.RESIZEMODE,
    tintColor: val && Colors.G979797,
  }),
});
