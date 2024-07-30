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
  increaseIconSize,
  FontsValues,
  increaseFontSize,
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
import {useFontSize} from '../../../components/FontSizeContext';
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
  const {fontSize, iconSize} = useFontSize();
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
    handleWorkFlowHeaderModal();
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
                          iconSize,
                        )}
                      />
                      <Text
                        style={
                          JobStatusValue === Status.COMPLETED
                            ? ToggleSwitchStyles.sharetxtNext(fontSize)
                            : ToggleSwitchStyles.sharetxt(fontSize)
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
                      imageUrl={
                        enableInstructions
                          ? require('../../../assets/Images/InstrImg.png')
                          : require('../../../assets/Images/imgbook.png')
                      }
                      // filledInstr
                      imageStyle={styles.showOpeninstStepsImg(iconSize)}
                    />
                    <View
                      style={{
                        width: 'auto',
                        paddingVertical: 5,
                      }}>
                      {/* <Text style={styles.toggleInstTxt(fontSize)}>
                        {enableInstructions
                          ? 'Enable  Instructions'
                          : 'Disable Instructions'}
                      </Text> */}
                      {enableInstructions ? (
                        <Text style={styles.toggleInstTxt(fontSize)}>
                          Enable Instructions
                        </Text>
                      ) : (
                        <Text style={styles.toggleInstTxt(fontSize)}>
                          Disable Instructions
                        </Text>
                      )}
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
                    onPress={() => handleShowOpenSteps()}>
                    <CustomIcon
                      imageUrl={require('../../../assets/Images/show-steps.png')}
                      imageStyle={styles.showOpenStepsImg(iconSize)}
                    />
                    <Text style={styles.showOpenStepsTxt(fontSize)}>
                      {!showOpenSteps ? 'Show Open Steps' : 'Show All Steps'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={() => shareFun(item)}>
                  <View style={ToggleSwitchStyles.headerModal}>
                    <Icon
                      name={'share-social'}
                      size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                      style={ToggleSwitchStyles.woheadericon}
                    />

                    <Text style={styles.shareText(fontSize)}>Share</Text>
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
                      imageStyle={styles.globalSearchIcon(iconSize)}
                    />
                    <Text style={ToggleSwitchStyles.sharetxt(fontSize)}>
                      Search
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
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
      </Modal>     
    </View>
  );
};
export default WorkFlowHeaderModal;

const styles = StyleSheet.create({
  globalSearchIcon: iconSize => ({
    marginTop: 2,
    marginLeft: 5,
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  shareText: fontSize => ({
    // marginTop: 10,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    marginLeft: 7,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,
  }),
  showOpenStepsTxt: fontSize => ({
    // marginTop: 10,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    marginLeft: 7,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,
  }),
  showOpenStepsImg: iconSize => ({
    // marginTop: 10,
    marginLeft: 4,
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  showOpeninstStepsImg: iconSize => ({
    // marginTop: 10,
    marginLeft: 4,
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  toggleInstTxt: fontSize => ({
    // marginTop: 10,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    marginLeft: 5,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,

    // backgroundColor: 'red',
    paddingHorizontal: 5,
  }),
  toggleInstImg: iconSize => ({
    // marginTop: 10,
    marginLeft: 5,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  updateStatusImg: (val, iconSize) => ({
    // marginTop: 10,
    marginLeft: 3,
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
    tintColor: val && Colors.G979797,
  }),
});
