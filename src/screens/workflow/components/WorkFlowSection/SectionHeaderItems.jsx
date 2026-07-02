import { View, Text, StyleSheet, Platform, Pressable } from 'react-native'
import React, { useState, useCallback, useEffect} from 'react'
import { equipmentDeleteProp, FlexProps, FontsFamily, FontsValues, IconSizes, increaseFontSize, increaseIconSize } from '../../../../utils/Values';
import { ContentTypes, notesTagsTypes, Status, Varaitions, WINDOWHEIGHT, WINDOWWIDTH } from '../../../../utils/constants';
import EquipmentCard from '../../../equipment/components/EquipmentCard';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { useFontSize } from '../../../../components/FontSizeContext';
import { getUserFromStorageAsync, saveUserInLocalStorageAsync } from '../../../../services/LocalStorage';
import EditPlusIcon from '../../../../assets/Images/EditPlus.svg';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import DeleteTagModal from '../../../workorder/modals/tagdeletemodal/DeleteTagModal';
import ColorModal from '../../../workorderdetails/ColorModal';
import { deleteWfEquipFun } from '../../../equipment/workflows/workflowEquipUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import SectionHeaderMainRow from './WFHeader/SectionHeaderMainRow';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import DynamicTagRow from '../../../../components/DynamicTagRow';
import Workorderstyles from '../../../workorder/workorder/WorkorderStyles';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { isTablet } from 'react-native-device-info';
import { fetchIsStartedbyRefId } from '../../../../services/StatusChangeService';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { scale } from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../../../utils/Strings';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';


const SectionHeaderItems = ({
    workflowHeaderRouteParams,
    sono,
    sectionWfId,
    navigation,
    assignmentId,
    isScrollingRef,
    pressTimeoutRef,
    isReadOnly,
    onReadOnlyPress,
    isStickyCompact = false,
    inStickyOverlay = false,
    onCollapsedLayout,
}) => {
    const section = useWorkflowDataStore(
        state => (sectionWfId ? state.workflowsById[sectionWfId] : null)
    );
    const { fontSize,iconSize } = useFontSize();
    const statusData = useLabourStore(state => state.statusData);
    const isCollapsed = useWorkflowUIStore(
        state => state.collapsedSections[sectionWfId]
    );
    
    const toggleSection = useWorkflowUIStore((s) => s.toggleSection);

    const [DeleteTag, SetDeleteTag] = useState({});
    const [DeleteTagModalVisible, setDeleteTagModalVisible] = useState(false);
    const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');
    const [ColorModalVisible, setColorModalVisible] = React.useState(false);
    const [serviceId, setServiceId] = React.useState('');
    const [tagsStartY, setTagsStartY] = React.useState(0);
    const tagsViewRef = React.useRef(null);
      const orientation = HandleModeChange();
const [expanded, setExpanded] = React.useState(false);
const [showDots, setShowDots] = React.useState(false);
const equipmentItem = section?.Equipments?.[0];
const hasEquipment = Boolean(equipmentItem?.equipment_id);
const compactEquipmentTitle = [
    equipmentItem?.equipment_type,
    equipmentItem?.manufacturer_code,
].filter(Boolean).join(' / ') || Strings.EQUIPMENTINFO;
const compactEquipmentMeta = [
    equipmentItem?.model_number ? `Model: ${equipmentItem.model_number}` : null,
    equipmentItem?.serial_number ? `Serial: ${equipmentItem.serial_number}` : null,
].filter(Boolean).join('   ');

 const scrollWidth =
    tagsStartY <= 100 - 1
      ? orientation !== 'LANDSCAPE'
        ? WINDOWWIDTH * 0.68
        : isTablet()
        ? WINDOWWIDTH * 1.4
        : WINDOWWIDTH * 1.6
      : orientation !== 'LANDSCAPE'
      ? WINDOWWIDTH
      : isTablet()
      ? WINDOWWIDTH * 1.6
      : WINDOWWIDTH * 1.9;


    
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
        toggleSection(id);
    }, [toggleSection]);

    /* <-------- EXPANSION SECTION END -------------------------->*/

    /* <=== EQUIP SECTION START ===================================>*/

    const completeStepLevel = useCallback(async (specificStep, flag) => {
        try {
            const { updateStep } = useWorkflowDataStore.getState();
            await updateStepComplete(specificStep.workorder_step_id, flag);
            updateStep(specificStep.workorder_step_id, specificStep);
            await processWorkflowCompletion({
                specificStep,
                sono,
                assignmentId,
            });
        } catch (error) {
            console.error("Error in completeStepLevel:", error);
        }
    }, [assignmentId, sono]);

    const equipmentUpdate = useCallback(
    async (equipId, woWfId, workflowSteps) => {
        const { stepsById } = useWorkflowDataStore.getState();
        const wfIdNum = Number(MathTruncStringHandler(woWfId));

        // Find the CREATE EQUIPMENT step — mirrors how WorkFlowCreateEquipmentComponent
        // uses 'item' directly. Try DB results first; fall back to a store scan for
        // wostepsid-nested steps whose work_order_workflow_id is 0 in the DB, causing
        // getWorkflowStepsForEquipment to return nothing.
        let foundStep = null;
        if (Array.isArray(workflowSteps) && workflowSteps.length > 0) {
            const id = MathTruncHandler(workflowSteps[0]?.work_order_workflow_step_id);
            foundStep = stepsById[id] || null;
        }
        if (!foundStep) {
            foundStep = Object.values(stepsById).find(step => {
                const isInWf =
                    Number(step.work_order_workflow_id) === wfIdNum ||
                    Number(step.parent_work_order_workflow_id) === wfIdNum;
                const isCreateEquip =
                    String(step.type || step.step_type || '') === ContentTypes.CREATEEQUIPMENT;
                return isInWf && isCreateEquip && step.step_complete === 1;
            }) || null;
        }

        if (!foundStep) {
            await deleteWfEquipFun(equipId, woWfId, sono);
            return;
        }

        // Mirror WorkFlowCreateEquipmentComponent.equipmentUpdate:
        // remove the equipment from the workflow array, then cascade step completion.
        const specificStep = { ...foundStep, step_complete: 0 };
        deleteWfEquipFun(equipId, woWfId, sono);
        await completeStepLevel(specificStep, true);
    },
    [completeStepLevel, sono]
);


    /* <-------- EQUIP SECTION END -------------------------->*/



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
        const updateWorkflowArray  = useWorkflowDataStore.getState().updateWorkflowArray;

        updateWorkflowArray(workorderworkflowId, "tags", (tags) => {
            const tagId = String(tag?.id ?? '');
            const tagExisted = tags.some(i =>
                String(i?.tag_id ?? '') === tagId || String(i?.id ?? '') === tagId
            );
            return tagExisted ? tags : [...tags, tag];
        });

        setWorkorderworkflowId('');
    }, [workorderworkflowId]);


    const handlerLongClick = useCallback((tag) => {
        setDeleteTagModalVisible(true);
        SetDeleteTag(tag);
    }, [])

    const handleTagDeletePush = useCallback((tagId, woWfId) => {
        const { updateWorkflowArray } = useWorkflowDataStore.getState();

        updateWorkflowArray(woWfId, "tags", (tags) =>
            tags.filter(tag => MathTruncStringHandler(tag.id) !== MathTruncStringHandler(tagId))
        );
    }, []);

      const addTagButton = (
        <Pressable
         testID={workflows_test_ids.workflow_add_tag}
         accessible={true}
         accessibilityLabel={workflows_test_ids.workflow_add_tag}
         onPressIn={() => tagHandler(section?.work_order_workflow_id)}>
          <View style={styles.addTagView}      
          pointerEvents={statusData?.complete_status == 1 ? Status.NONE : Status.AUTO}>
            <Text style={styles.tagText(fontSize)}>Add Tag</Text>
            <Icon
              name={Strings.ADDPLUS}
              size={increaseIconSize(IconSizes.SMALL, iconSize)}
              color={'black'}
            />
          </View>
        </Pressable>
      );


    /* <-------- TagModal SECTION END -------------------------->*/

    // The sticky-header overlay can keep pointing at a workflow id for one
    // render after that workflow/section is removed. In that window the store
    // lookup returns undefined, so bail out instead of rendering a header
    // (and child actions) against a missing section.
    if (sectionWfId && !section) {
        return null;
    }

    return (
        <View
            testID="workflow-card"
            accessible={true}
            accessibilityLabel={"workflow-card"}
            style={styles.sectionHeaderContainerStyles(
                isCollapsed,
                isStickyCompact,
                inStickyOverlay,
            )}>
            {inStickyOverlay ? (
                <>
                    {/* Collapsed sticky view = title + equipment name. The overlay
                        clips just below this block; tags / note sit underneath and
                        are revealed as it expands. Single layer, consistent
                        content — nothing to crossfade, so it can't ghost. */}
                    <View
                        onLayout={e =>
                            onCollapsedLayout?.(e.nativeEvent.layout.height)
                        }>
                        <SectionHeaderMainRow
                            section={section}
                            sectionWfId={sectionWfId}
                            workflowHeaderRouteParams={workflowHeaderRouteParams}
                            headerExpandHandler={headerExpandHandler}
                            completeStepLevel={completeStepLevel}
                            navigation={navigation}
                            sono={sono}
                            statusData={statusData}
                            assignmentId={assignmentId}
                            isScrollingRef={isScrollingRef}
                            pressTimeoutRef={pressTimeoutRef}
                            isReadOnly={isReadOnly}
                            onReadOnlyPress={onReadOnlyPress}
                        />
                        {hasEquipment && (
                            <View style={styles.compactEquipmentRow}>
                                <Text
                                    style={styles.compactEquipmentTitle(fontSize)}
                                    numberOfLines={1}>
                                    {compactEquipmentTitle}
                                </Text>
                                {!!compactEquipmentMeta && (
                                    <Text
                                        style={styles.compactEquipmentMeta(fontSize)}
                                        numberOfLines={1}>
                                        {compactEquipmentMeta}
                                    </Text>
                                )}
                            </View>
                        )}
                    </View>
                    {section?.workflow_note && (
                        <View style={WorkFlowStyles.workorderLabelView}>
                            <Text style={WorkFlowStyles.labelText(fontSize)}>
                                {section?.workflow_note}
                            </Text>
                        </View>
                    )}
                    <DynamicTagRow
                        tags={section?.tags}
                        expanded={expanded}
                        setExpanded={setExpanded}
                        showDots={showDots}
                        setShowDots={setShowDots}
                        scrollWidth={scrollWidth}
                        iconStyle={Workorderstyles.iconHorizontal}
                        onLongPressTag={handlerLongClick}
                        leadingComponent={addTagButton}
                    />
                </>
            ) : (
                <>
                    <SectionHeaderMainRow
                        section={section}
                        sectionWfId={sectionWfId}
                        workflowHeaderRouteParams={workflowHeaderRouteParams}
                        headerExpandHandler={headerExpandHandler}
                        completeStepLevel={completeStepLevel}
                        navigation={navigation}
                        sono={sono}
                        statusData={statusData}
                        assignmentId={assignmentId}
                        isScrollingRef={isScrollingRef}
                        pressTimeoutRef={pressTimeoutRef}
                        isReadOnly={isReadOnly}
                        onReadOnlyPress={onReadOnlyPress}
                    />

                    {section?.workflow_note &&
                        <View style={WorkFlowStyles.workorderLabelView}>
                            <Text style={WorkFlowStyles.labelText(fontSize)}>
                                {section?.workflow_note}
                            </Text>
                        </View>
                    }

                    <DynamicTagRow
                        tags={section?.tags}
                        expanded={expanded}
                        setExpanded={setExpanded}
                        showDots={showDots}
                        setShowDots={setShowDots}
                        scrollWidth={scrollWidth}
                        iconStyle={Workorderstyles.iconHorizontal}
                        onLongPressTag={handlerLongClick}
                        leadingComponent={addTagButton}
                    />
                    {hasEquipment && (
                        <View style={styles.paddingH8}>
                            <EquipmentCard
                                key={equipmentItem?.equipment_id}
                                item={equipmentItem}
                                section={section}
                                navigation={navigation}
                                route={{params: workflowHeaderRouteParams, pageName: 'workflows' }}
                                equipmentUpdate={equipmentUpdate}
                                referencetype={'workflows'}
                                work_order_workflow_id={section?.work_order_workflow_id}
                                deleteProp={equipmentDeleteProp?.workflow}
                            />
                        </View>
                    )}
                </>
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

    sectionHeaderContainerStyles: (flag, isStickyCompact, inStickyOverlay) => ({
        backgroundColor: '#fff',
        // Inside the pinned overlay the outer overlay provides the single
        // shadow. Carrying elevation/shadow here too makes Android composite a
        // dark box while the crossfade animates opacity, and stacks shadows
        // during the fade — so drop them when rendered in the overlay.
        elevation: inStickyOverlay ? 0 : 4,
        margin: 4,
        marginTop: 0,
        marginBottom: flag || isStickyCompact ? 0 : 8,
        padding: isStickyCompact ? 3 : 4,
        borderRadius: 8,
        borderColor: '#c9c9c9',
        borderWidth: flag || isStickyCompact ? 1 : 0,
        borderBottomWidth: flag ? 0 : 1,
        borderBottomLeftRadius: flag && !isStickyCompact ? 0 : 8,
        borderBottomRightRadius: flag && !isStickyCompact ? 0 : 8,
        ...Platform.select({
            ios: inStickyOverlay
                ? {}
                : {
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
        addTagView: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      borderRadius: scale(20),
      backgroundColor: Colors.TXTINPT,
      padding:scale(2),
      margin: scale(2),
        },
        tagText: (fontSize) => ({
        color: 'black',
        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
        fontFamily: FontsFamily.SOFIAPRO,
        textAlign: 'center',
        marginLeft: 4,
      }),
      paddingH8: {paddingHorizontal: 8},
      compactEquipmentRow: {
        marginHorizontal: 8,
        marginTop: 3,
        paddingTop: 3,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: Colors.gray4,
      },
      compactEquipmentTitle: fontSize => ({
        color: Colors.black3,
        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
        fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
      }),
      compactEquipmentMeta: fontSize => ({
        color: Colors.grey35,
        fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
        fontFamily: FontsFamily.SOFIAPRO,
        marginTop: 1,
      }),

});
