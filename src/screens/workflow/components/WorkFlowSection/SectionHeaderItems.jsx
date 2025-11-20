import { View, Text, StyleSheet, Platform, Image, TouchableOpacity } from 'react-native'
import React, { useState, useCallback, useEffect, } from 'react'
import Icon from 'react-native-vector-icons/Ionicons';
import { equipmentDeleteProp, FlexProps, IconNames, IconSizes, increaseIconSize } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { ADDEQUIPMENT, ContentTypes, CREATEEQUIPMENT, Status, Varaitions, WINDOWHEIGHT } from '../../../../utils/constants';
import EquipmentCard from '../../../equipment/components/EquipmentCard';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { useFontSize } from '../../../../components/FontSizeContext';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import ViewFormIconButton from '../../WorkFlowUtils/ViewFormModals/ViewFormModal';
import { getUserFromStorageAsync } from '../../../../services/LocalStorage';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
import EditPlusIcon from '../../../../assets/Images/EditPlus.svg';
import EquipmentAddIcon from '../../../../assets/Images/EquipAdd.svg';
import EquipAddRed from '../../../../assets/Images/EquipAddRed.svg';
import { WorkflowsTestIds } from '../../../../utils/AutomationTestId';
import { deleteWorkflowEquipFun } from '../../../equipment/workflows/workflowEquipUtils';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { useWorkflowContext } from '../../WorkflowContext';
import TagItems from '../../../workorder/workorder/tags/TagItems';
import { getCustomerEquipmentCount } from '../../../../services/EquipmentServices';


const SectionHeaderItems = ({
    workflowHeaderRouteParams,
    sono,
    section,
    analyzedData,
    navigation,
    replaceWorkflowStep,
    blueMemoryBoardHandler,
    memoryBoardHandler,
    tagHandler,
    handlerLongClick,
    completeStepLevel,
    handleOpenRequiredStepsModal
}) => {
    const { fontSize, iconSize } = useFontSize();
    const { isInMemoryBoard, setworkflows,
        setWorkOrderList, } = useTabData();
    const orientation = HandleModeChange();
    const iconSizeValue = increaseIconSize(22, iconSize);
  const {
    collapsedSections,
    setCollapsedSections,
  } = useWorkflowContext();

    const [createEqpenable, setCreateEqpenable] = useState(false);

    const addWorkflowEquipment = (item) => {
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
    }

    const getEnabledvalues = async () => {
        const create_equipment = await getUserFromStorageAsync('create_equipment');
        setCreateEqpenable(create_equipment);
    };
    useEffect(() => {
        getEnabledvalues();
    }, [])

    const handleOpenCloseWorkFlows = async (id) => {
        const savedState = await getUserFromStorageAsync(
            'WORKFLOW_SCROLL_POSITIONS',
        );
        let handleHeaderData;
        if (savedState) {
            if (Object.hasOwn(savedState, workflowHeaderRouteParams?.sono)) {
                handleHeaderData = {
                    ...savedState,
                    [workflowHeaderRouteParams?.sono]: {
                        ...savedState?.[workflowHeaderRouteParams?.sono],
                        [id]: !savedState?.[workflowHeaderRouteParams?.sono][id],
                    },
                };
            } else {
                handleHeaderData = {
                    ...savedState,
                    [workflowHeaderRouteParams?.sono]: {
                        [id]: true,
                    },
                };
            }
        } else {
            handleHeaderData = { [workflowHeaderRouteParams?.sono]: { [id]: true } };
        }

        await saveUserInLocalStorageAsync(
            handleHeaderData,
            'WORKFLOW_SCROLL_POSITIONS',
        );
    }

    const headerExpandHandler = useCallback((id) => {
        handleOpenCloseWorkFlows(id)
        setCollapsedSections(prev => {
            return {
                ...prev,
                [id]: !prev[id],
            };
        });

    }, [collapsedSections]);


    const workflowEquipCreateHandler = async (item) => {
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
                    refreshnewEquipment: refreshnewEquipment,
                    pageName: 'workflows',
                    // route: workflowHeaderRouteParams?.route,
                    // from_screen: workflowHeaderRouteParams?.from_screen ? workflowHeaderRouteParams?.from_screen : '',
                },
            });
        } else {

            addWorkflowEquipment(item);
        }
    }

    const refreshnewEquipment = equipment => {
        setworkflows(prevWorkflows => {
            return prevWorkflows.map(workflow => {
                const equipmentIndex = workflow.Equipments.findIndex(
                    eq => eq.equipment_id === equipment?.data?.equipment_id,
                );
                // If the equipment is found, replace it with the new equipment
                if (equipmentIndex !== -1) {
                    const updatedWorkflow = {
                        ...workflow,
                        Equipments: [
                            ...workflow.Equipments.slice(0, equipmentIndex),
                            equipment,
                            ...workflow.Equipments.slice(equipmentIndex + 1),
                        ],
                    };
                    return updatedWorkflow;
                }
                // If equipment not found, return the original workflow
                return workflow;
            });
        });
    };

    const equipmentUpdate = (equipId, woWfId) => {
        deleteWorkflowEquipFun(
            equipId,
            woWfId,
            setworkflows,
            setWorkOrderList,
        );
    };
    


    return (
        <View
            style={styles.sectionHeaderContainerStyles(
                collapsedSections[section?.work_order_workflow_id],
            )}>
            <TouchableOpacity testID='woFlow' onPress={() => headerExpandHandler(section?.work_order_workflow_id)}>
                <View style={WorkFlowStyles.wfnameStyle}>
                    <View style={styles.flexRow}>
                        <View
                            style={styles.justifyAlignCenter}>
                            <TouchableOpacity
                                onPress={() => handleOpenRequiredStepsModal(section)}
                                // disabled={
                                //   it?.workflow_complete === 1
                                // }
                                activeOpacity={0.8}>
                                <View style={WorkFlowStyles.checkmarkView}>
                                    {section?.workflow_complete ? (
                                        <Icon
                                            name={IconNames.CHECKMARK}
                                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                                            style={WorkFlowStyles.checkMark}
                                        />
                                    ) : (
                                        <Icon
                                            name={IconNames.STOP}
                                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                                            color={Colors.white}
                                            style={WorkFlowStyles.checkMark}
                                        />
                                    )}
                                </View>
                            </TouchableOpacity>
                        </View>

                        <View
                            style={[
                                styles.orientationBasedWidth(orientation),
                                { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' },
                            ]}>
                            <Text
                                // numberOfLines={2}
                                style={[
                                    WorkFlowStyles.workflownameView(fontSize),
                                    { flexShrink: 1, marginRight: 4 },
                                ]}
                            >
                                {section.workflow_name} :
                                <Text style={{ color: Colors.gray10, fontSize: 12 }}>
                                    {` (${analyzedData?.completedStepsCount}/${section?.intial_Workflows_steps?.length})`}
                                </Text>
                            </Text>


                        </View>
                    </View>
                    <View
                        pointerEvents={
                            workflowHeaderRouteParams?.jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                        }
                        style={[styles.addquipment]}>
                        <ViewFormIconButton
                            formItem={section}
                            navigation={navigation}
                            sono={sono}
                            completeStepLevel={completeStepLevel}
                            interfacenumber={workflowHeaderRouteParams?.interfacenumber}
                            viewFormRequired={analyzedData?.viewFormRequired}
                            replaceWorkflowStep={replaceWorkflowStep}
                        />
                        {createEqpenable === true && (
                            <View style={styles.addequipmentimg}>
                                {section?.Equipments?.length > 0 ? (
                                    <TouchableOpacity
                                        testID='WorkFlowEqptEdit'
                                        onPress={() =>
                                            addWorkflowEquipment(section)
                                        }>
                                        <Image
                                            source={require('../../../../assets/Images/EditEqptimg.png')}
                                            style={WorkFlowStyles.usericon(iconSize)}
                                        />
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity
                                        testID='wflEqptCreation'
                                        onPress={() => workflowEquipCreateHandler(section)}>
                                        {!analyzedData?.equipRequired
                                            ? (<EquipmentAddIcon
                                                width={iconSizeValue}
                                                height={iconSizeValue}
                                                style={WorkFlowStyles.usericon(iconSize)}
                                            />) : (<EquipAddRed
                                                width={iconSizeValue}
                                                height={iconSizeValue}
                                                style={WorkFlowStyles.usericon(iconSize)}
                                            />)
                                        }
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                        {section.isInMemoryBoard || isInMemoryBoard ? (
                            <TouchableOpacity testID='mBoardBlue'
                                onPress={() => blueMemoryBoardHandler(section)}>
                                <BlueMemoryBoardIcon
                                    width={iconSizeValue}
                                    height={iconSizeValue}
                                    style={WorkFlowStyles.usericon(iconSize)}
                                />
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                testID='mBoard'
                                onPress={() => memoryBoardHandler(section)}>
                                <MemoryBoardIcon
                                    width={iconSizeValue}
                                    height={iconSizeValue}
                                    style={WorkFlowStyles.usericon(iconSize)}
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </TouchableOpacity>
            <View style={WorkFlowStyles.workorderLabelView}>
                <View>
                    <Text style={WorkFlowStyles.labelText(fontSize)}>
                        {section?.workflow_note}
                    </Text>
                </View>
                <View
                    pointerEvents={
                        workflowHeaderRouteParams?.jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                    }
                    style={WorkFlowStyles.addTagView}>
                    <View style={WorkFlowStyles.addTagsecondView}>
                        <TouchableOpacity
                            testID={WorkflowsTestIds.wfTagAddButton}
                            onPress={() => tagHandler(section?.work_order_workflow_id)}>
                            <View style={WorkFlowStyles.descTag}>
                                <Text style={WorkFlowStyles.descTagTxt(fontSize)}>Tag</Text>

                                <EditPlusIcon
                                    width={15}
                                    height={15}
                                    style={styles.editPlusIcon}
                                />
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
            <View
                pointerEvents={
                    workflowHeaderRouteParams?.jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                }>
                <View style={WorkFlowStyles.tagsView}>
                    <View
                        style={styles.flexRowWrap}>
                        {section?.tags?.length > 0 && section?.tags?.map((it, i) => (
                            <TagItems
                                key={i}
                                it={it}
                                handlerLongClick={handlerLongClick}
                            />
                        ))}
                    </View>
                </View>
            </View>
            <View style={styles.paddingH8}>
                {section?.Equipments?.length > 0 && (
                    <EquipmentCard
                        item={section?.Equipments[0]}
                        section={section}
                        key={section?.Equipments[0]}
                        navigation={navigation}
                        route={{params: workflowHeaderRouteParams, pageName: 'workflows' }}
                        equipmentUpdate={equipmentUpdate}
                        referencetype={'workflows'}
                        work_order_workflow_id={section?.work_order_workflow_id}
                        deleteProp={equipmentDeleteProp?.workflow}
                    />
                )}
            </View>
        </View>
    )
}

export default React.memo(SectionHeaderItems)


const styles = StyleSheet.create({
    addequipmentimg: { paddingRight: 10 },
    addquipment: { marginTop: 2, flexDirection: 'row', alignItems: 'center', right: 9 },

    sectionHeaderContainerStyles: flag => ({
        backgroundColor: '#fff',
        elevation: 4,
        margin: 4,
        marginTop: 0,
        marginBottom: flag ? 0 : 8,
        padding: Platform.OS === 'ios' ? 0 : 4,
        borderRadius: 8,
        borderColor: '#c9c9c9',
        borderWidth: flag ? 1 : 0,
        borderBottomWidth: flag ? 0 : 1,
        borderBottomLeftRadius: flag ? 0 : 8,
        borderBottomRightRadius: flag ? 0 : 8,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
            },
        }),
    }),
    justifyAlignCenter: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    orientationBasedWidth: (orientation) => ({
        width:
            orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 75) / 100
                : (WINDOWHEIGHT * 32) / 100,
        flexDirection: FlexProps.COLUMN
    }),
    editPlusIcon: { color: 'black', marginLeft: 3 },
    flexRowWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 3,
    },
    flexRow: { flexDirection: FlexProps.DIRECTIONROW },

});