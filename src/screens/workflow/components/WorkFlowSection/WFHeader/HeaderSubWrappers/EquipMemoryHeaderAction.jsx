import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, TouchableOpacity, Image } from 'react-native';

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
import { useWebSocket } from '../../../../../WebSocket/WebSocketContext';
import { processSocketWorkOrderData } from '../../../../SocketWorkflows/handleSocketWorkflows';
import { increaseIconSize } from '../../../../../../utils/Values';
import { useTabData } from '../../../../../../navigation/CreateTopTabContext/TabDataContext';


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
    const {
        getFlagForSocketRender,
        resetFlagForSocketRender,
    } = useWebSocket();
    const { setWorkOrderList, expandedSteps,
        setExpandedSteps, setServiceOrderNotes, setworkodrDetailsTags } = useTabData();
    const isCompleted = workflowHeaderRouteParams?.jobStatus === Status.COMPLETED;
    const [createEqpenable, setCreateEqpenable] = useState(false);
    const iconSizeValue = increaseIconSize(22, iconSize);

    const checkAndUpdateData = useCallback(async () => {
        const { fetchFlag, workOrderData } = getFlagForSocketRender();

        await
            processSocketWorkOrderData({
                fetchFlag,
                workOrderData,
                sono,
                resetFlagForSocketRender,
                expandedSteps,
                setExpandedSteps,
                setWorkOrderList,
                setServiceOrderNotes,
                setworkodrDetailsTags
            });
    }, [getFlagForSocketRender, resetFlagForSocketRender]);

    useEffect(() => {
        let mounted = true;
        getUserFromStorageAsync('create_equipment').then(val => {
            if (mounted) setCreateEqpenable(!!val);
        });
        checkAndUpdateData();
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
                        <TouchableOpacity
                            testID="WorkFlowEqptEdit"
                            onPress={() => addWorkflowEquipment(section)}
                        >
                            <Image
                                source={require('../../../../../../assets/Images/EditEqptimg.png')}
                                style={WorkFlowStyles.usericon(iconSize)}
                            />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            testID="wflEqptCreation"
                            onPress={() => workflowEquipCreateHandler(section)}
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
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* MEMORY BOARD */}
            {section?.isInMemoryBoard ? (
                <TouchableOpacity
                    testID="mBoardBlue"
                    onPress={() => blueMemoryBoardHandler(section)}
                >
                    <BlueMemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                    />
                </TouchableOpacity>
            ) : (
                <TouchableOpacity
                    testID="mBoard"
                    onPress={() => memoryBoardHandler(section)}
                >
                    <MemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                    />
                </TouchableOpacity>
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
};
