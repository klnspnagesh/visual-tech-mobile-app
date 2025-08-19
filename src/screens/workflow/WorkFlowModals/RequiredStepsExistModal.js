import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
  FlatList,
  ScrollView,
} from 'react-native';
import { CustomerModalStyles } from '../../workorder/modals/customermodal/CustomerModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AttachmentDimensions,
  FlexProps,
  FontsFamily,
  FontsValues,
  IconNames,
  IconSizes,
  JustifyContentProps,
  ModalPositions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import { WINDOWHEIGHT, WINDOWWIDTH } from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import { updateAllStepCompleteAsOne } from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { workflowUpDateStep } from '../../../services/WorkFlowService';
import NetInfo from '@react-native-community/netinfo';
import { useFontSize } from '../../../components/FontSizeContext';
import { WorkOrderUseContext } from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import { HandleModeChange } from '../../../utils/OrientationChange';
const Close = '../../../assets/Images/CloseOverlay.png';

import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import TableComponent from '../../../utils/TableComponent';

const RequiredStepsExistModal = ({ ...props }) => {
  const { fontSize, iconSize } = useFontSize();

  const [internetConnection, setinternetConnection] = React.useState(true);
  const { dispatch } = WorkOrderUseContext();

  const orientation = HandleModeChange();

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });
  const iconSizeValue = increaseIconSize(24, iconSize);


  const tableData = [
    { id: '1', name: 'Inspectioas', stepType: 'Required' },
    { id: '2', name: 'Approval', stepType: 'Optional' },
    { id: '3', name: 'Review', stepType: 'Required' },
    { id: '4', name: 'Sign Off', stepType: 'Mandatory Review' },
    { id: '5', name: 'QA Check', stepType: 'Conditional' },
    { id: '6', name: 'Finalize', stepType: 'Required' },
    // Add more to test scrolling
  ];
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        {/* <TouchableOpacity
          style={CustomerModalStyles.mainView}
          onPress={props.props}> */}
        <View style={CustomerModalStyles.mainView}>
          <View style={CustomerModalStyles.newView(orientation)}>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                padding: 5,
                backgroundColor: Colors.blue7,
                borderTopRightRadius: 8,
                borderTopLeftRadius: 8
              }}>
              <View>
                <Text style={styles.titleOfModal(fontSize)}>
                  {props?.requiredCountWorkflow > 0
                    ? 'Required Steps Exist'
                    : 'Open Steps Remaining'}
                </Text>
              </View>
              <View>
                <TouchableOpacity onPress={props.props}>
                  <CloseIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                  />
                </TouchableOpacity>
              </View>
            </View>



            <TableComponent tableData={tableData} />


            <View style={{
              flexDirection: 'row',
              alignContent: 'center',
              marginTop: 10,
              paddingHorizontal: 10,


            }}>
              <View style={styles.remainSteps}>
                {props?.requiredCountWorkflow === 0 &&
                  props?.nonRequiredCountWorkflow === 0 ? (
                  <View style={styles.remainStepsSub}>
                    <Text style={styles.cancelTxt(fontSize)}>
                      View Open Steps
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    disabled={props?.requiredCountWorkflow === null}
                    onPress={() => {
                      if (props?.allStepsChecked) {
                        const isSingleCheckRequired =
                          props?.requiredCountWorkflow === 0
                            ? props?.isAllRequiredStepsAreDone
                            : false;
                        props.viewRemaingOpenStepsFun(
                          isSingleCheckRequired,
                          props?.getIsReqWWID,
                          'children',
                        );
                      } else {
                        const isSingleCheckRequired =
                          props?.requiredCountWorkflow > 0
                            ? props?.isAllRequiredStepsAreDone
                            : false;
                        const isSingleCheckRequired2 =
                          props?.requiredCountWorkflow > 0
                            ? props?.isAllNonRequiredStepsAreDone
                            : false;
                        props.viewRemaingOpenStepsFun(
                          isSingleCheckRequired,
                          props?.getIsReqWWID,
                          'single',
                          isSingleCheckRequired2,
                        );
                      }
                      props.props();
                    }}>
                    <View style={styles.remainStepsSub}>
                      <Text style={styles.cancelTxt(fontSize)}>
                        View Open Steps
                      </Text>

                    </View>

                  </TouchableOpacity>
                )}
              </View>


              <View style={{ alignSelf: 'center', flexDirection: 'row' }}>
                <View style={styles.concelModal}>
                  {/* <TouchableOpacity onPress={props.props}>
                        <View style={styles.cancelModalSub}>
                          <Text style={styles.cancelTxt(fontSize)}>Cancel</Text>
                          <Icon
                            name={IconNames.CLOSE}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            color={Colors.INBLACK}
                            style={styles.closeIcon}
                          />
                        </View>
                      </TouchableOpacity> */}
                  {props?.requiredCountWorkflow === 0 ? (
                    <TouchableOpacity
                      onPress={async () => {
                        if (internetConnection) {
                          dispatch({
                            type: 'WORK_FLOW_CONFORM',
                            payload: true,
                          });
                          updateAllStepCompleteAsOne(props?.getIsReqWWID)
                            .then()
                            .catch();
                        } else {
                          updateAllStepCompleteAsOne(props?.getIsReqWWID)
                            .then()
                            .catch();
                          try {
                            await workflowUpDateStep(
                              props?.getIsReqWWID,
                              0,
                              1,
                            );
                          } catch (error) { }
                        }
                        await props?.forciblyCompletes(props?.getIsReqWWID);
                        props?.props();
                      }}>
                      <View style={styles.confirmNoBlur}>
                        <Text style={styles.cancelTxt(fontSize)}>
                          Confirm
                        </Text>
                        <Icon
                          name={IconNames.SAVE}
                          size={increaseIconSize(
                            FontsValues.SMALL,
                            iconSize,
                          )}
                          color={Colors.INBLACK}
                          style={styles.confirmIconStyles}
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.confirmSub}>
                      <Text style={styles.cancelTxt(fontSize)}>
                        Confirm
                      </Text>
                      <Icon
                        name={IconNames.SAVE}
                        size={increaseIconSize(
                          FontsValues.SMALLMEDIUM,
                          iconSize,
                        )}
                        // color={Colors.G979797}
                        style={styles.confirmIconStyles}
                      />
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>

        </View>
        {/* </TouchableOpacity> */}
      </Modal>
    </View>
  );
};

export default RequiredStepsExistModal;

const styles = StyleSheet.create({
  confirmNoBlurTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  tableContainer: {
    width: '90%',
    marginVertical: 5,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: Colors.gray4,
    // borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    maxHeight: WINDOWHEIGHT * 20 / 100, // 👈 40% of screen height (perfect for modal)
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray4,
  },
  headerCell: {
    flex: 1,
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    paddingVertical: 8,
    paddingHorizontal: 5,
    textAlign: 'center',
    borderRightWidth: 1,
    borderRightColor: Colors.gray4,
    // backgroundColor: '#f0f0f0',
    color: Colors.black,
  },
  cell: {
    flex: 1,
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    paddingVertical: 8,
    paddingHorizontal: 5,
    textAlign: 'center',
    borderRightWidth: 1,
    borderRightColor: Colors.gray4,
    color: Colors.INBLACK,
  },
  evenRow: {
    backgroundColor: '#f9f9f9',
  },
  oddRow: {
    backgroundColor: '#ffffff',
  },
  confirmNoBlur: {
    height: 30,
    width: '90%',
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: 'center'
    // backgroundColor: Colors.E9EBEC,
  },
  confirmIconStyles: { left: 5, marginTop: 2 },
  confirmText: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
    // color: Colors.G979797,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
  confirmSub: {
    height: 30,
    width: '50%',
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: 'center'
    // backgroundColor: Colors.E9EBEC,
  },
  closeIcon: { marginTop: 2, marginLeft: 4 },
  cancelTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  cancelModalSub: {
    height: 30,
    width: '90%',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: 'center',
  },
  concelModal: {
    width: '90%',
    // backgroundColor:'red',
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // alignSelf:'center'
  },
  remainStepsTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.INBLACK,
  }),

  remainStepsTxt2: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.G979797,
  }),

  remainStepsSub: {
    height: 30,
    width: (WINDOWWIDTH * 45) / 100,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    borderBottomColor: Colors.gray4,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  remainSteps: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,

  },
  titleOfModal: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.5,
    color: Colors.white,
  }),
});
