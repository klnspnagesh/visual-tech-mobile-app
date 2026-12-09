import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import {theme} from '../../../theme';
import {
  ModalPositions,
  AttachmentDimensions,
  scaleIconBox,
} from '../../../utils/Values';
import {ToggleSwitchStyles} from '../ToggleSwitchStyles';
import {ORIGINALWOMASTERFIELDS, Status, TAGSEARCH} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import WoStatusUpdateModal from './WoStatusUpdateModal';
import GenericActionModal from './GenericActionModal';
import {EventRegister} from 'react-native-event-listeners';
import { getSharePin } from '../../login/pinStore';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import {HandleModeChange} from '../../../utils/OrientationChange';
import SharingOptionsModal from '../../workorder/workorder/modals/SharingOptionsModal';
import CryptoJS from 'crypto-js';
import Environment from '../../../config/Environment';

import ShareIcon from '../../../assets/Images/share.svg';
import GlobalSearchIcons from '../../../assets/Images/global_search.svg';
import StatusIcon from '../../../assets/Images/Status.svg';
import GreytatusIcon from '../../../assets/Images/GreyStatus.svg';
import OpenStepsIcon from '../../../assets/Images/OpenSteps.svg';
import RequiredIcon from '../../../assets/Images/Required.svg';
import AllStepsIcon from '../../../assets/Images/AllSteps.svg';
import MenuIcon from '../../../assets/Images/menu.svg';
import Colors from '../../../utils/Colors';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { workflows_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import { useRenamedText } from '../../../Hooks/usePageNames';
import useWorkflowDataStore from '../../../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import useWorkflowUIStore from '../../../screens/workflow/WorkflowStore/stores/WorkflowUIStore';
import { createActivityLine } from '../../../services/StatusChangeService';
import { ModalStrings, ModalActions } from './ModalStrings';
import PageTutorialsMenuRow, { useTutorialsMenuAction } from '../../../components/organisms/walkthrough/PageTutorialsMenuRow';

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
  showHideFields,
  assignmentId
}) => {
  let orientation = HandleModeChange();
  const {fontSize} = useFontSize();
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();

  const JobStatusValue = status;
  const item = {
    id: route?.sono,
    Customer: {id: route?.custNo},
      assignId:assignmentId
  };
  const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] = useState(false);
  const showInstructions = useWorkflowUIStore(state => state.showInstructions);
  const setShowInstructions = useWorkflowUIStore(state => state.setShowInstructions);
  const [showOpenSteps, setShowOpenSteps] = useState(false);
  const [stepMode, setStepMode] = useState('open');
  const [shareURL, setShareURL] = useState('');
  const [sharingModal, setSharingModal] = useState(false);
  // iOS only: a Modal can't be presented while this menu's Modal is still dismissing,
  // so on iOS the share modal opens from this menu's onDismiss instead.
  const openShareOnDismissRef = useRef(false);
  const [calculateSessionVisible, setCalculateSessionVisible] = useState(false);
  const statusPreference =
          showHideFields?.find(item => item?.master_field == ORIGINALWOMASTERFIELDS.WOSTATUS);
  EsLintIssues && handleClick;
  const handleClick = () => {
    handleWorkFlowHeaderModal();
  };
  const iconSizeValue = 22;
  const handleUpdateStatus = () => {
    setWorkFlowStatusModalVisible(true);
    handleWorkFlowHeaderModal();
  };
  const handleShowInst = async () => {
    setShowInstructions(!showInstructions);
  };

  const handleShowOpenSteps = async () => {
    setShowOpenSteps(!showOpenSteps);
    EventRegister.emit('SHOW_OPEN_STEPS', showOpenSteps);
  };

    const handleCycleStepMode = () => {
      let nextMode;
      if (stepMode === 'open') {
        nextMode = 'all';
      } else if (stepMode === 'all') {
        nextMode = 'required';
      } else {
        nextMode = 'open';
      }

      setStepMode(nextMode);
      EventRegister.emit('SHOW_STEP_MODE', nextMode);
    };

  React.useEffect(() => {
    if (title === Strings.MEDIACENTER2) {
      setShowOpenSteps(false);
    }
    if (title === Strings.WODETAIL) {
      setShowOpenSteps(false);
    }
  }, [title]);

  const checkAllWorkflowsCompleted = () => {
    const workflowsById = useWorkflowDataStore.getState().workflows;
    const allWfs = Object.values(workflowsById);

    if (!allWfs || allWfs.length === 0) return true;

    return allWfs.every(wf => {
      const isComplete = wf.workflow_complete === 1 || wf.workflow_complete === '1';
      return isComplete;
    });
  };

  const handleCalculateSessionClick = () => {
    const allCompleted = checkAllWorkflowsCompleted();

    if (allCompleted) {
      // Call API directly if all workflows are completed
      handleCalculateSessionAction('CALCULATE');
    } else {
      // Show modal if workflows are incomplete
      setCalculateSessionVisible(true);
    }
    handleWorkFlowHeaderModal();
  };

  const handleCalculateSessionAction = async (actionKey) => {
    if (actionKey === 'CALCULATE') {
      try {

        // Call the service function to calculate session for all workflows
        const result = await createActivityLine(
          sono,
          '',
          0
        );

        // TODO: Handle success response - refresh data, show success message, etc.
      } catch (error) {
        console.error('❌ Error calculating session:', error);
        // TODO: Handle error - show error message to user
      }
      finally{
        setCalculateSessionVisible(false)
        
      }
    }
  };

  const handleSharePress = async item => {
  await shareOptionModalFun(item);
  handleWorkFlowHeaderModal();
};

  const shareOptionModalFun = async item => {
    const User = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const Password = useLoginDetailsStore.getState()?.[Strings.PSWD];
    const company =  useLoginDetailsStore.getState()?.[Strings.COMPANYID];
    const enableTrainingValue = useLoginDetailsStore.getState()?.enabled_training;

    const secretKeyforPin = getSharePin();
    if (!secretKeyforPin) {
      console.error('Secret key missing');
      return;
    }

    const encryptedPin = CryptoJS.AES.encrypt(
      Password,
      secretKeyforPin,
    ).toString();

        const encryptedUserName = CryptoJS.AES.encrypt(
      User,
      secretKeyforPin,
    ).toString();

    const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');
    const encodedUserName = encryptedUserName.replace(/\//g, '_').replace(/\+/g, '-');

          const enabledTraining =
     enableTrainingValue === true || enableTrainingValue === 'true' ? 1 : 0;

     const woidAndAssign = encodeURIComponent(
  `woid=${item?.id}&assign_id=${assignmentId}`
);

    const Url =
      Environment.shareUrl +
      `#/WoDetails/${woidAndAssign}/${item?.Customer?.id}/${encodedUserName}/${encodedPass}/${company}/1/${enabledTraining}`;

    http: setShareURL(Url);
    if (Platform.OS === 'ios') {
      openShareOnDismissRef.current = true;
    } else {
      setSharingModal(!sharingModal);
    }
  };

  // Tutorials: closes this menu and opens the screen's tour (on iOS once this
  // menu has dismissed, like Share).
  const tutorials = useTutorialsMenuAction(handleWorkFlowHeaderModal);

  const handleHeaderModalDismiss = () => {
    tutorials.onMenuDismiss();
    if (openShareOnDismissRef.current) {
      openShareOnDismissRef.current = false;
      setSharingModal(true);
    }
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        onDismiss={handleHeaderModalDismiss}
        visible={handleWorkflowHeaderCloseModal}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_header_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_header_backdrop}
          onPress={handleWorkFlowHeaderModal}
          style={ToggleSwitchStyles.wfHeadermodalfirst}>
          <View style={ToggleSwitchStyles.wfHeadercenteredView(orientation)}>
            <TouchableWithoutFeedback
              style={ToggleSwitchStyles.wfHeadermodalView}>
              <View style={ToggleSwitchStyles.wfHeadermodalView}>
                {statusPreference?.view &&
                  (
                    <View
                      pointerEvents={
                        (JobStatusValue?.complete_status == 1 || !statusPreference?.view) ? 'none' : 'auto'
                      }>
                      <Pressable testID={workflows_test_ids.workflow_update_status} accessible={true} accessibilityLabel={workflows_test_ids.workflow_update_status} onPress={handleUpdateStatus}
                        style={{ opacity: (JobStatusValue?.complete_status == 1 || !statusPreference?.view) ? 0.5 : 1 }}
                      >
                        <View style={ToggleSwitchStyles.headerModal}>
                          <View>
                            <StatusIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                            />
                          </View>

                          <Text style={styles.shareText(fontSize)}>
                            Update Status
                          </Text>
                        </View>
                      </Pressable>
                    </View>
                  )
                }
                   <Pressable
                testID={workflows_test_ids.workflow_share}
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_share}
                  onPress={() => {
                    shareOptionModalFun(item);
                    handleWorkFlowHeaderModal();
                  }}>
                  <View style={ToggleSwitchStyles.headerModal}>
                    <ShareIcon width={iconSizeValue} height={iconSizeValue} />
                    <Text style={styles.shareText(fontSize)}>Share</Text>
                  </View>
                </Pressable>

                <View
                  style={ToggleSwitchStyles.headerModal}
                  pointerEvents={
                    JobStatusValue?.complete_status == 1 ? 'none' : 'auto'
                  }>
                  <Pressable
                  testID={workflows_test_ids.workflow_menu_icon}
                  accessible={true}
                  accessibilityLabel={workflows_test_ids.workflow_menu_icon}
                    style={[ToggleSwitchStyles.headerModal, styles.menuRowShrink]}
                    onPress={() => handleShowInst()}>
                    <MenuIcon width={iconSizeValue} height={iconSizeValue} />
                    <View style={styles.menuLabelWrap}>
                    <Text
                      style={[
                        styles.shareText(fontSize),
                        {minWidth: 160, textAlign: 'left'},
                      ]}>
                      {showInstructions
                        ? 'Disable Instructions'
                        : 'Enable Instructions'}
                    </Text>
                    </View>
                  </Pressable>
                </View>

                <View
                  style={ToggleSwitchStyles.headerModal}
                  pointerEvents={JobStatusValue?.complete_status == 1 ? 'none' : 'auto'}>
                  <Pressable
                    testID={workflows_test_ids.workflow_step_mode}
                    accessible={true}
                    accessibilityLabel={workflows_test_ids.workflow_step_mode}
                    style={[ToggleSwitchStyles.headerModal, styles.menuRowShrink]}
                    onPress={handleCycleStepMode}>

                    {/* Dynamic Icon */}
                    {stepMode === 'open' ? (
                      <OpenStepsIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    ) : stepMode === 'all' ? (
                      <AllStepsIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    ) : (
                      <RequiredIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    )}

                    <View style={styles.menuLabelWrap}>
                    {/* Dynamic Text */}
                    <Text  style={[
                        styles.shareText(fontSize),
                        {minWidth: 170, textAlign: 'left'},
                      ]}>
                      {stepMode === 'open'
                        ? 'Show Open Steps'
                        : stepMode === 'all'
                          ? 'Show All Steps'
                          : 'Show Required Steps'}
                    </Text>
                    </View>
                  </Pressable>
                </View>

                <PageTutorialsMenuRow
                  rowStyle={ToggleSwitchStyles.headerModal}
                  textStyle={styles.shareText(fontSize)}
                  iconSize={iconSizeValue}
                  onPress={tutorials.onPress}
                />

                {/* <View
                  style={ToggleSwitchStyles.headerModal}
                  pointerEvents={JobStatusValue?.complete_status == 1 ? 'none' : 'auto'}>
                  <Pressable
                    style={ToggleSwitchStyles.headerModal}
                    onPress={handleCalculateSessionClick}>
                    <MenuIcon width={iconSizeValue} height={iconSizeValue} />
                    <View style={{justifyContent:'center',alignItems:'center'}}>
                    <Text  style={[
                        styles.shareText(fontSize),
                        {minWidth: 170, textAlign: 'left'},
                      ]}>
                      Calculate Session
                    </Text>
                    </View>
                  </Pressable>
                </View> */}

                {/* <Pressable
                  onPress={() => {
                    SubNavigation({
                      to: TAGSEARCH,
                      params: {action: true, isSearch: true},
                      navigation: navigation,
                    });
                    handleWorkFlowHeaderModal();
                  }}>
                  <View style={ToggleSwitchStyles.headerModal}>
                    <GlobalSearchIcons
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />

                    <Text style={styles.shareText(fontSize)}>Search</Text>
                  </View>
                </Pressable> */}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>

      </Modal>
      {workFlowStatusModalVisible && <WoStatusUpdateModal
        modalVisible={workFlowStatusModalVisible}
        handleModal={() => setWorkFlowStatusModalVisible(false)}
        navigation={navigation}
        status={status?.status}
        sono={route?.sono}
        assignmentId={assignmentId}
        handleNewStatusPush={handleNewStatusPush}
        handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
      />}
      <SharingOptionsModal
        visible={sharingModal}
        close={() => setSharingModal(false)}
        url={shareURL}
        item={item}
      />
      {calculateSessionVisible && (
        <GenericActionModal
          modalVisible={calculateSessionVisible}
          handleModal={() => setCalculateSessionVisible(false)}
          title={ModalStrings.CALCULATE_SESSION.title}
          description={rt(ModalStrings.CALCULATE_SESSION.description)}
          actions={[
            ModalActions.CALCULATE,
            ModalActions.CANCEL,
          ]}
          onSelectAction={handleCalculateSessionAction}
        />
      )}
    </View>
  );
};
export default WorkFlowHeaderModal;

const styles = StyleSheet.create({
  globalSearchIcon: iconSize => ({
    marginTop: 2,
    marginLeft: 5,
    width: scaleIconBox(theme.iconSize.px18),
    height: scaleIconBox(theme.iconSize.px18),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  shareText: fontSize => ({
    fontSize: theme.fontSize.base,
    marginLeft: 10,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.5,
    color:Colors.black,
    // Wraps beside its icon at a large text size instead of running off
    // the right edge of the popover.
    flexShrink: 1,
  }),
  // The labelled rows sit inside another row, so each level has to be
  // allowed to shrink for the label to wrap.
  menuRowShrink: {flexShrink: 1},
  menuLabelWrap: {justifyContent: 'center', alignItems: 'center', flexShrink: 1},
    openText: fontSize => ({
    fontSize: theme.fontSize.base,
    marginLeft: 10,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.5,
  }),
});
