import { View, Text, StyleSheet, Platform, Pressable } from 'react-native'
import React, { useState, useCallback, useEffect} from 'react'
import {theme, useThemeColors} from '../../../../theme';
import { equipmentDeleteProp, FlexProps } from '../../../../utils/Values';
import { notesTagsTypes, Status, Varaitions, WINDOWHEIGHT, WINDOWWIDTH } from '../../../../utils/constants';
import EquipmentCard from '../../../equipment/components/EquipmentCard';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { useFontSize } from '../../../../components/FontSizeContext';
import { getUserFromStorageAsync, saveUserInLocalStorageAsync } from '../../../../services/LocalStorage';
import EditPlusIcon from '../../../../assets/Images/EditPlus.svg';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import DeleteTagModal from '../../../workorder/modals/tagdeletemodal/DeleteTagModal';
import ColorModal from '../../../workorderdetails/ColorModal';
import { deleteWfEquipFun, uncheckCreateEquipmentStep } from '../../../equipment/workflows/workflowEquipUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import SectionHeaderMainRow from './WFHeader/SectionHeaderMainRow';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import DynamicTagRow from '../../../../components/DynamicTagRow';
import Workorderstyles from '../../../workorder/workorder/WorkorderStyles';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { isTablet } from 'react-native-device-info';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { scale } from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
// (unused since the Add Tag pill moved to AddTagFace) import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../../../utils/Strings';
import { MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { workflowReferenceTypes } from '../../WorkflowParent';
import { workflowPermission } from '../../WorkflowParent';
import {AddTagFace} from '../../../../components/molecules/AddTagChip';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import { WORKFLOWS_TOUR_ID } from '../../WorkFlowWalkthrough';
import { useRenamedText } from '../../../../Hooks/usePageNames';
import { useIsViewOnlyWorkflow } from '../../WorkflowStore/stores/ViewOnlyWorkflowStore';

const SectionHeaderItems = ({
    workflowHeaderRouteParams,
    sono,
    sectionWfId,
    navigation,
    assignmentId,
    isScrollingRef,
    pressTimeoutRef,
    isReadOnly: isWoReadOnly,
    onReadOnlyPress: onWoReadOnlyPress,
    isStickyCompact = false,
    inStickyOverlay = false,
    onCollapsedLayout,
}) => {
    const section = useWorkflowDataStore(
        state => (sectionWfId ? state.workflowsById[sectionWfId] : null)
    );
    // A workflow outside the user's teams is view-only: locked like a read-only work order,
    // with its own message. Otherwise the work order's own lock and message apply unchanged.
    const isViewOnly = useIsViewOnlyWorkflow(section);
    const isReadOnly = isWoReadOnly || isViewOnly;
    const onReadOnlyPress = useCallback(() => {
        if (!isWoReadOnly && isViewOnly) {
            useLabourStore.getState().setToastMessage(Strings.WORKFLOW_NOT_IN_TEAM);
            return;
        }
        onWoReadOnlyPress?.();
    }, [isWoReadOnly, isViewOnly, onWoReadOnlyPress]);
    const { fontSize } = useFontSize();
    const themeColors = useThemeColors();
    // Built-in text shows the sponsor's page names (display only).
    const rt = useRenamedText();
    const statusData = useLabourStore(state => state.statusData);
    const isCollapsed = useWorkflowUIStore(
        state => state.collapsedSections[sectionWfId]
    );
    
    const toggleSection = useWorkflowUIStore((s) => s.toggleSection);
    const canCreateWorkflowTag = getRolePermission(workflowPermission('tags.create'));
    const canDeleteWorkflowTag = getRolePermission(workflowPermission('tags.delete'));
    // Page tour targets: the in-list card only (the pinned overlay is a copy of
    // it), and its tag row only when it has tags or the Add Tag button.
    const cardTourRef = useWalkthroughTarget(inStickyOverlay ? null : WORKFLOWS_TOUR_ID, 'card');
    const tagsTourRef = useWalkthroughTarget(
        !inStickyOverlay && (canCreateWorkflowTag || section?.tags?.length > 0) ? WORKFLOWS_TOUR_ID : null,
        'tags',
    );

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
].filter(Boolean).join(' / ') || rt(Strings.EQUIPMENTINFO);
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
        deleteWfEquipFun(equipId, woWfId, sono);
        await uncheckCreateEquipmentStep(woWfId, sono, assignmentId, workflowSteps);
    },
    [sono, assignmentId]
);

    /* <-------- EQUIP SECTION END -------------------------->*/

    /* <=== TagModal SECTION START ===================================>*/
    const tagHandler = useCallback((work_order_workflow_id) => {
        if (!canCreateWorkflowTag) return;
        setColorModalVisible(true);
        setServiceId(sono);
        setWorkorderworkflowId(work_order_workflow_id);
    }, [sono, canCreateWorkflowTag])

    const handleClearAction = useCallback(() => {
        setServiceId('');
        setWorkorderworkflowId('');
  }, [])

    const handleNewTagPush = useCallback((tag) => {
        if (!canCreateWorkflowTag) return;
        const updateWorkflowArray  = useWorkflowDataStore.getState().updateWorkflowArray;

        updateWorkflowArray(workorderworkflowId, "tags", (tags) => {
            const tagId = String(tag?.id ?? '');
            const tagExisted = tags.some(i =>
                String(i?.tag_id ?? '') === tagId || String(i?.id ?? '') === tagId
            );
            return tagExisted ? tags : [...tags, tag];
        });

        setWorkorderworkflowId('');
    }, [workorderworkflowId, canCreateWorkflowTag]);

    const handlerLongClick = useCallback((tag) => {
        if (!canDeleteWorkflowTag) return;
        setDeleteTagModalVisible(true);
        SetDeleteTag(tag);
    }, [canDeleteWorkflowTag])

    const handleTagDeletePush = useCallback((tagId, woWfId) => {
        if (!canDeleteWorkflowTag) return;
        const { updateWorkflowArray } = useWorkflowDataStore.getState();

        updateWorkflowArray(woWfId, "tags", (tags) =>
            tags.filter(tag => MathTruncStringHandler(tag.id) !== MathTruncStringHandler(tagId))
        );
    }, [canDeleteWorkflowTag]);

      const addTagButton = canCreateWorkflowTag && (
        <Pressable
         testID={workflows_test_ids.workflow_add_tag}
         accessible={true}
         accessibilityLabel={workflows_test_ids.workflow_add_tag}
         onPressIn={() => isReadOnly ? onReadOnlyPress?.() : tagHandler(section?.work_order_workflow_id)}>
          <AddTagFace style={styles.addTagView} textStyle={styles.tagText(fontSize)} pointerEvents={statusData?.complete_status == 1 ? Status.NONE : Status.AUTO} />
        </Pressable>
      );


    // Shown under everything else in the header of a view-only workflow.
    const viewOnlyNotice = isViewOnly ? (
        <Text
            testID={workflows_test_ids.workflow_not_in_team_text(sectionWfId)}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_not_in_team_text(sectionWfId)}
            style={[styles.viewOnlyText, { color: themeColors.bodyText }]}>
            {Strings.WORKFLOW_NOT_IN_TEAM}
        </Text>
    ) : null;

    if (sectionWfId && !section) {
        return null;
    }

    return (
        <View
            ref={cardTourRef}
            testID="workflow-card"
            accessible={true}
            accessibilityLabel={"workflow-card"}
            style={[
                styles.sectionHeaderContainerStyles(
                    isCollapsed,
                    isStickyCompact,
                    inStickyOverlay,
                ),
                // A workflow card is the tenant's body colour, as web.
                { backgroundColor: themeColors.body },
            ]}>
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
                        onLongPressTag={isViewOnly ? onReadOnlyPress : handlerLongClick}
                        leadingComponent={addTagButton}
                        instanceId={sectionWfId}
                    />
                    {viewOnlyNotice}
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

                    {/* Plain block wrapper for the page tour (the row is full
                        width either way); a ref on the Add Tag button itself
                        would land on DynamicTagRow's hidden measuring copy. */}
                    <View ref={tagsTourRef} collapsable={false}>
                    <DynamicTagRow
                        tags={section?.tags}
                        expanded={expanded}
                        setExpanded={setExpanded}
                        showDots={showDots}
                        setShowDots={setShowDots}
                        scrollWidth={scrollWidth}
                        iconStyle={Workorderstyles.iconHorizontal}
                        onLongPressTag={isViewOnly ? onReadOnlyPress : handlerLongClick}
                        leadingComponent={addTagButton}
                        instanceId={sectionWfId}
                    />
                    </View>
                    {hasEquipment && (
                        <View style={styles.paddingH8} pointerEvents={isViewOnly ? Status.NONE : Status.AUTO}>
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
                    {viewOnlyNotice}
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
                referenceType={workflowReferenceTypes().workflow}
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
        fontSize: theme.fontSize.sm,
        fontFamily: theme.fontFamily.regular,
        textAlign: 'center',
        marginLeft: 4,
      }),
      paddingH8: {paddingHorizontal: 8},
      viewOnlyText: {
        marginHorizontal: 8,
        marginTop: 2,
        marginBottom: 2,
        fontSize: theme.fontSize.xs,
        fontFamily: theme.fontFamily.regular,
        fontStyle: 'italic',
      },
      compactEquipmentRow: {
        marginHorizontal: 8,
        marginTop: 3,
        paddingTop: 3,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: Colors.gray4,
      },
      compactEquipmentTitle: fontSize => ({
        color: Colors.black3,
        fontSize: theme.fontSize.sm,
        fontFamily: theme.fontFamily.black,
      }),
      compactEquipmentMeta: fontSize => ({
        color: Colors.grey35,
        fontSize: theme.fontSize.xxs,
        fontFamily: theme.fontFamily.regular,
        marginTop: 1,
      }),

});
