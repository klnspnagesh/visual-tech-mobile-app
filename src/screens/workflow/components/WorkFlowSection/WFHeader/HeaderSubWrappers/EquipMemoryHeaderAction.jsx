import React, { useCallback, useEffect, useState } from 'react';
import { View, Image, Pressable, Text, ActivityIndicator } from 'react-native';

// Icons
import EquipmentAddIcon from '../../../../../../assets/Images/EquipAdd.svg';
import EquipAddRed from '../../../../../../assets/Images/EquipAddRed.svg';
import BlueMemoryBoardIcon from '../../../../../../assets/Images/BlueMemoryBoard.svg';
import MemoryBoardIcon from '../../../../../../assets/Images/MemoryBoard.svg';
import ViewFormIconButton from '../../../../WorkFlowUtils/ViewFormModals/ViewFormModal';
import { WorkFlowStyles } from '../../../../WorkFlowStyles';
import { ADDEQUIPMENT, CREATEEQUIPMENT, Status } from '../../../../../../utils/constants';
import { getUserFromStorageAsync } from '../../../../../../services/LocalStorage';
import { SubNavigation } from '../../../../../../navigation/SubNavigation';
import { getCustomerEquipmentCount } from '../../../../../../services/EquipmentServices';
import { increaseIconSize } from '../../../../../../utils/Values';
import ViewFormIcon from '../../../../../../assets/Images/View_Form_Icon.svg';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../../../utils/Colors';
import { statusChangeApi } from '../../../../../../services/StatusChangeService';


const EquipMemoryHeaderAction = ({
    section,
    iconSize,
    navigation,
    analyzedData,
    pendingFormSteps,
    sono,
    completeStepLevel,
    workflowHeaderRouteParams,

    blueMemoryBoardHandler,
    memoryBoardHandler,
}) => {
    const isCompleted = workflowHeaderRouteParams?.jobStatus === Status.COMPLETED;
    const [createEqpenable, setCreateEqpenable] = useState(false);
    const iconSizeValue = increaseIconSize(22, iconSize);
      const [showLoader, setShowLoader] = useState(false);

  const now = new Date();
    const getRoundedHHMM = (date) => {
        let hours = date.getHours();
        let minutes = date.getMinutes();

        // Round minutes to nearest 5 (rounded up)
        let rounded = Math.ceil(minutes / 5) * 5;

        // If rounded hits 60 → reset to 0 and increase hour
        if (rounded === 60) {
            rounded = 0;
            hours = (hours + 1) % 24;
        }

        const hh = String(hours).padStart(2, "0");
        const mm = String(rounded).padStart(2, "0");

        return `${hh}${mm}`;
    };
  const  roundTime= getRoundedHHMM(now);

    const handlePress = async () => {
        try {
            let apiObj = {
                workorder_id: sono,
                laborstatus: 'test',
                starttime: roundTime,
                reference_id: section?.work_order_workflow_id,
                reference_type: '101',
                uuid: "b7a1c9e2-4f3ea9e44",
            };
            const res = await statusChangeApi(apiObj);   // call API
            setShowLoader(true);
            console.log("API response:", res);

        } catch (err) {
            console.error("API error:", err);
        } finally {
            // setShowLoader(false);       // hide loader
        }
    };


    useEffect(() => {
        let mounted = true;
        getUserFromStorageAsync('create_equipment').then(val => {
            if (mounted) setCreateEqpenable(!!val);
        });
        return () => { mounted = false; };
    }, []);

    /* <=== EQUIP SECTION START ===================================>*/
    const workflowEquipCreateHandler = useCallback(async (item) => {
        const custEquipCount = await getCustomerEquipmentCount(workflowHeaderRouteParams?.custNo) ?? 0

        if (custEquipCount <= 0) {
            SubNavigation({
                to: CREATEEQUIPMENT,
                navigation: navigation,
                params: {
                    equipment_id: 0,
                    sono: workflowHeaderRouteParams?.sono,
                    jobStatus: workflowHeaderRouteParams?.jobStatus,
                    custNo: workflowHeaderRouteParams?.custNo,
                    customerName: workflowHeaderRouteParams?.customerName,
                    interfacenumber: workflowHeaderRouteParams?.interfacenumber,
                    customerDesc: workflowHeaderRouteParams?.customerDesc,
                    work_order_workflow_id:
                        item?.work_order_workflow_id,
                    workorder_step_id: 0,
                    type: 'Add',
                    pageName: 'workflows',
                    // route: workflowHeaderRouteParams?.route,
                    // from_screen: workflowHeaderRouteParams?.from_screen ? workflowHeaderRouteParams?.from_screen : '',
                },
            });
        } else {

            addWorkflowEquipment(item);
        }
    }, [workflowHeaderRouteParams])

    const addWorkflowEquipment = useCallback((item) => {
        SubNavigation({
            to: ADDEQUIPMENT,
            navigation: navigation,
            params: {
                sono: workflowHeaderRouteParams?.sono,
                jobStatus: workflowHeaderRouteParams?.jobStatus,
                custNo: workflowHeaderRouteParams?.custNo,
                customerName: workflowHeaderRouteParams?.customerName,
                work_order_workflow_id:
                    item?.work_order_workflow_id,
                workorder_step_id: 0,
                pageName: 'workflows',
                interfacenumber: workflowHeaderRouteParams?.interfacenumber,
                customerDesc: workflowHeaderRouteParams?.customerDesc,
                type: 'Add',
            },
        });
    }, [navigation, workflowHeaderRouteParams])


    /* <-------- EQUIP SECTION END -------------------------->*/


    return (
        <View
            pointerEvents={isCompleted ? Status.NONE : Status.AUTO}
            style={styles.headerSideActionsView}
        >
            {/* Timer BUTTON */}
            <View  style={{justifyContent:'center',alignItems:'center'}}>
                <Pressable onPress={handlePress}>
                    {showLoader ? (
                        <ActivityIndicator size="small" />
                    ) : (
                        <Icon
                            name={"play-circle-outline"}
                            color={Colors.black2}
                            size={27}

                        />
                    )}
                </Pressable>
            </View>
            {/* VIEW FORM BUTTON */}
            <ViewFormIconButton
                formItem={pendingFormSteps}
                navigation={navigation}
                sono={sono}
                completeStepLevel={completeStepLevel}
                interfacenumber={workflowHeaderRouteParams?.interfacenumber}
                viewFormRequired={analyzedData?.viewFormRequired}
            />

            {/* EQUIPMENT ICONS */}
            {createEqpenable === true && (
                <View style={{ paddingRight: 10 }}>
                    {section?.Equipments?.length > 0 ? (
                        <Pressable
                            testID="WorkFlowEqptEdit"
                            onPressIn={() => addWorkflowEquipment(section)}
                            hitSlop={styles.hitSlopEqptbtnStyle}
                        >
                            <Image
                                source={require('../../../../../../assets/Images/EditEqptimg.png')}
                                style={WorkFlowStyles.usericon(iconSize)}
                            />
                        </Pressable>
                    ) : (
                        <Pressable
                            testID="wflEqptCreation"
                            onPressIn={() => workflowEquipCreateHandler(section)}
                             hitSlop={styles.hitSlopEqptbtnStyle}
                        >
                            {!analyzedData?.equipRequired ? (
                                <EquipmentAddIcon
                                    width={iconSizeValue}
                                    height={iconSizeValue}
                                    style={WorkFlowStyles.usericon(iconSize)}
                                />
                            ) : (
                                <EquipAddRed
                                    width={iconSizeValue}
                                    height={iconSizeValue}
                                    style={WorkFlowStyles.usericon(iconSize)}
                                />
                            )}
                        </Pressable>
                    )}
                </View>
            )}

            {/* MEMORY BOARD */}
            {section?.isInMemoryBoard ? (
                <Pressable
                    testID="mBoardBlue"
                    onPressIn={() => blueMemoryBoardHandler(section)}
                    hitSlop={styles.hitSlopEqptbtnStyle}
                >
                    <BlueMemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                    />
                </Pressable>
            ) : (
                <Pressable
                    testID="mBoard"
                    onPressIn={() => memoryBoardHandler(section)}
                    hitSlop={styles.hitSlopEqptbtnStyle}
                >
                    <MemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                    />
                </Pressable>
            )}
        </View>
    );
};

export default EquipMemoryHeaderAction;

const styles = {
    headerSideActionsView: {
        flexDirection: 'row',
        alignItems: 'center',
    },
     hitSlopEqptbtnStyle: {top: 10, bottom: 10, left: 5, right: 5}
};
