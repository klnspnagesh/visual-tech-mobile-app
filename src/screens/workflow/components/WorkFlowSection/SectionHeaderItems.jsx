import { View, Text, StyleSheet, Platform, Image, TouchableOpacity } from 'react-native'
import React, { useState, useCallback, useEffect, use, } from 'react'
import Icon from 'react-native-vector-icons/Ionicons';
import { equipmentDeleteProp, FlexProps, IconNames, IconSizes, increaseIconSize } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { ADDEQUIPMENT, ContentTypes, CREATEEQUIPMENT, notesTagsTypes, Status, Varaitions, WINDOWHEIGHT } from '../../../../utils/constants';
import EquipmentCard from '../../../equipment/components/EquipmentCard';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { useFontSize } from '../../../../components/FontSizeContext';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import ViewFormIconButton from '../../WorkFlowUtils/ViewFormModals/ViewFormModal';
import { getUserFromStorageAsync, saveUserInLocalStorageAsync } from '../../../../services/LocalStorage';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
import EditPlusIcon from '../../../../assets/Images/EditPlus.svg';
import EquipmentAddIcon from '../../../../assets/Images/EquipAdd.svg';
import EquipAddRed from '../../../../assets/Images/EquipAddRed.svg';
import { WorkflowsTestIds } from '../../../../utils/AutomationTestId';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { useWorkflowContext } from '../../WorkflowContext';
import TagItems from '../../../workorder/workorder/tags/TagItems';
import { getCustomerEquipmentCount } from '../../../../services/EquipmentServices';
import AddMemoryBoardNote from '../../../memoryBoard/AddMemoryBoardNote';
import MemoryBoardModalPreview from '../../../memoryBoard/MemoryBoardModalPreview';
import DeleteTagModal from '../../../workorder/modals/tagdeletemodal/DeleteTagModal';
import ColorModal from '../../../workorderdetails/ColorModal';
import useWorkflowStore from '../../WorkflowStore/stores/workflowStore';
import { getWorkflowStepsForEquipment } from '../utils/WFDbUtils/woFlowDbUtils';
import { deleteWorkflowEquipFun } from '../../../equipment/workflows/workflowEquipUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';


const SectionHeaderItems = ({
    workflowHeaderRouteParams,
    sono,
    sectionWfId,
    analyzedData,
    navigation,
    handleOpenRequiredStepsModal
}) => {
    const workflowsById = useWorkflowStore(state => state.workflowsById);
    const section = workflowsById ? workflowsById[sectionWfId] : null;
    const sectionData = null;
    const { fontSize, iconSize } = useFontSize();
    const { setWorkOrderList, isInMemoryBoard, setworkflows, handleIsInMemoryBoard, } = useTabData();
    const orientation = HandleModeChange();
    const iconSizeValue = increaseIconSize(22, iconSize);
    const {
        collapsedSections,
        setCollapsedSections,
    } = useWorkflowContext();

    const [createEqpenable, setCreateEqpenable] = useState(false);
    const [wfId, setWfId] = useState(null);
    const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] = useState(false);
    const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [DeleteTag, SetDeleteTag] = useState({});
    const [DeleteTagModalVisible, setDeleteTagModalVisible] = useState(false);
    const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');
    const [ColorModalVisible, setColorModalVisible] = React.useState(false);
    const [serviceId, setServiceId] = React.useState('');

useEffect(() => {
    let mounted = true;
    getUserFromStorageAsync('create_equipment').then(val => {
      if (mounted) setCreateEqpenable(!!val);
    });
    return () => { mounted = false; };
  }, [workflowsById]);
    
    /* <=== EXPANSION SECTION START ===================================>*/
    const handleOpenCloseWorkFlows = useCallback(async (id) => {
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
    }, [workflowHeaderRouteParams?.sono]);

    const headerExpandHandler = useCallback((id) => {
        handleOpenCloseWorkFlows(id)
        setCollapsedSections(prev => {
            return {
                ...prev,
                [id]: !prev[id],
            };
        });

    }, [handleOpenCloseWorkFlows]);
    /* <-------- EXPANSION SECTION END -------------------------->*/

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
                    refreshnewEquipment: refreshnewEquipment,
                    pageName: 'workflows',
                    // route: workflowHeaderRouteParams?.route,
                    // from_screen: workflowHeaderRouteParams?.from_screen ? workflowHeaderRouteParams?.from_screen : '',
                },
            });
        } else {

            addWorkflowEquipment(item);
        }
    },[workflowHeaderRouteParams])

    const refreshnewEquipment = useCallback((equipment) => {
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
    },[])

    const completeStepLevel = useCallback(async (specificStep, flag) => {
        try {
            const { updateStep } = useWorkflowStore.getState();
            updateStep(specificStep.workorder_step_id, specificStep);
            await updateStepComplete(specificStep.workorder_step_id, flag);
            await processWorkflowCompletion({
                specificStep,
                sono,
            });
        } catch (error) {
            console.error("Error in completeStepLevel:", error);
        }
    }, []);

    const equipmentUpdate = useCallback(
        async (equipId, woWfId, workflowSteps) => {
            const { stepsById } = useWorkflowStore.getState();
            const steps = Array.isArray(workflowSteps) ? workflowSteps : [];

            if (!steps.length) {
                await deleteWorkflowEquipFun(equipId, woWfId, setWorkOrderList);
                return;
            }

            const stepObjects = steps
                .map((step) => {
                    const stepData = stepsById[step.work_order_workflow_step_id];
                    return stepData ? { ...stepData, step_complete: 0 } : null;
                })
                .filter(Boolean);

            for (const step of stepObjects) {
                await completeStepLevel(step, true); // ✅ await here
                await deleteWorkflowEquipFun(equipId, woWfId, setWorkOrderList);
            }
        },
        [setWorkOrderList, completeStepLevel]
    );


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
    },[navigation, workflowHeaderRouteParams])
    /* <-------- EQUIP SECTION END -------------------------->*/

    /* <=== MEMORYBOARD SECTION START ===================================>*/
    const memoryBoardHandler = useCallback((section) => {
        setAddMemoryBoardModalVisible(true);
        setWfId(section.work_order_workflow_id);
    }, []);
    const savePushInMemoryBoard = useCallback(workflowIdToUpdate => {
        const { updateWorkflowByIdArray } = useWorkflowStore.getState();
        updateWorkflowByIdArray(workflowIdToUpdate, "isInMemoryBoard", () =>
            true
        );  
    },[])

    const blueMemoryBoardHandler = useCallback((section) => {
        setMemoryBoardPreview(prev => !prev);
        setSelectedItem({ ...section, type: 'WORKFLOW' });
}, []);

    const removeInMemoryBoard = useCallback((workflowIdToUpdate) => {
        const { updateWorkflowByIdArray } = useWorkflowStore.getState();

        updateWorkflowByIdArray(workflowIdToUpdate, "isInMemoryBoard", () =>
            false
        );
    }, [])

    /* <-------- MEMORYBOARD SECTION END -------------------------->*/

    /* <=== TagModal SECTION START ===================================>*/
    const tagHandler = useCallback((work_order_workflow_id) => {
        setColorModalVisible(true);
        setServiceId(sono);
        setWorkorderworkflowId(work_order_workflow_id);
    }, [sono])


    const handleClearAction = useCallback(() => {
        setServiceId('');
        setWorkorderworkflowId('');
  }, [])

    const handleNewTagPush = useCallback((tag) => {
        const { updateWorkflowByIdArray } = useWorkflowStore.getState();
        updateWorkflowByIdArray(Number(workorderworkflowId), "tags", (tags) => [
            ...(Array.isArray(tags) ? tags : []),
            tag
        ]);

        setWorkorderworkflowId('');
    }, [workorderworkflowId]);


    const handlerLongClick = useCallback((tag) => {
        setDeleteTagModalVisible(true);
        SetDeleteTag(tag);
    }, [DeleteTag])

    const handleTagDeletePush = useCallback((tagId, woWfId) => {
        const { updateWorkflowByIdArray } = useWorkflowStore.getState();

        updateWorkflowByIdArray(woWfId, "tags", (tags) =>
            tags.filter(tag => Number(tag.id) !== Number(tagId))
        );
    }, []);


    /* <-------- TagModal SECTION END -------------------------->*/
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
                                    {` (${analyzedData?.completedStepsCount || 0}/${sectionData?.length})`}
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
                        key={section?.Equipments[0]?.equipment_id}
                        item={section?.Equipments[0]}
                        section={section}
                        navigation={navigation}
                        route={{params: workflowHeaderRouteParams, pageName: 'workflows' }}
                        equipmentUpdate={equipmentUpdate}
                        referencetype={'workflows'}
                        work_order_workflow_id={section?.work_order_workflow_id}
                        deleteProp={equipmentDeleteProp?.workflow}
                    />
                )}
            </View>

            {AddMemoryBoardModalVisible && (
                <AddMemoryBoardNote
                    ModalVisible={() => setAddMemoryBoardModalVisible(false)}
                    handleModal={AddMemoryBoardModalVisible}
                    mBoardProps={{
                        sono: workflowHeaderRouteParams.sono,
                        workflowId: wfId,
                        custNo: workflowHeaderRouteParams?.custNo,
                        customerName: workflowHeaderRouteParams?.customerName,
                        customerDesc: workflowHeaderRouteParams?.woObject?.description,
                    }}
                    workflow={true} 
                    savePushInMemoryBoard={savePushInMemoryBoard}
                />
            )}


            {MemoryBoardPreview && (
                <MemoryBoardModalPreview
                    ModalVisible={() => setMemoryBoardPreview(false)}
                    handleModal={MemoryBoardPreview}
                    navigation={navigation}
                    preview={selectedItem}
                    workflowpreview={true}
                    removeInMemoryBoard={removeInMemoryBoard}
                    mBoardProps={{
                        sono: workflowHeaderRouteParams.sono,
                        custNo: workflowHeaderRouteParams?.custNo,
                        customerName: workflowHeaderRouteParams.customerName,
                    }}
                    setIsInMemoryBoardState={() => handleIsInMemoryBoard(false)}
                />
            )}
            {DeleteTagModalVisible && (<DeleteTagModal
                handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
                handleDeleteTagCloseModal={DeleteTagModalVisible}
                tagname={DeleteTag}
                onHandleTagDeletePush={handleTagDeletePush}
                action={'workflow'}
            />)}

            {ColorModalVisible && (<ColorModal
                handlecolorModal={() => setColorModalVisible(false)}
                handleCloseModal={ColorModalVisible}
                serviceId={serviceId}
                equipmentId={''}
                workflowId={workorderworkflowId}
                onNewTagPush={handleNewTagPush}
                workorderworkflowId={workorderworkflowId}
                // onNewTagPushWorkFlow={handleNewTagPush}
                handleClearAction={handleClearAction}
                referenceType={notesTagsTypes.work_order_work_flow}
                workflowTag={true}
            />)}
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