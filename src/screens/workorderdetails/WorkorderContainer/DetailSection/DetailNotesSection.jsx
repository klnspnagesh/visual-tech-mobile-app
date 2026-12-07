import React, { memo, useCallback, useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import BlackIcon from '../../../../assets/Images/EditPencil.svg';
import AddIconSvg from '../../../../assets/Images/AddIcon.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import { NOTES } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import EmptyListView from '../../../../components/molecules/EmptyListView';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import NotesItem from '../../NotesItem';
import AddEditNoteNewModal from '../../../notes/AddEditNoteNewModal';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { shallow, useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { useAssignmentNotes } from '../AssignSectionData/useAssignSplitData';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { useNodeText } from '../../../../Hooks/usePageNames';
import useWoStepNotes, { compareNotesNewestFirst } from '../../../notes/useWoStepNotes';

const DetailNotesSection = memo(({ route, navigation, id, assignmentId, statusData }) => {

  const { sono, interfacenumber, custNo, customerName } = route?.params || {};

  const notesByIdMap = useAssignmentNotes(assignmentId);

  const upsertNotesById = useWorkOrderListStore(
    state => state.upsertNotesById
  );
  const deleteNoteById = useWorkOrderListStore(
    state => state.deleteNoteById
  );

  const { fontSize } = useFontSize();
  const iconSizeValue = 24;
  const canViewWoNotes = getRolePermission('workOrders.details.notes.view');
  const canCreateWoNotes = getRolePermission('workOrders.details.notes.create');

  const nt = useNodeText();
  const [isNoteModalVisible, setNoteModalVisible] = useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
  const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
  const { stepNotes } = useWoStepNotes(sono, !!canViewWoNotes);
  const allNotes = useMemo(
    () =>
      [
        ...(notesByIdMap || []).map(n => ({ ...n, note_id: String(n.note_id) })),
        ...stepNotes.map(n => ({ ...n, note_id: String(n.note_id) })),
      ].sort(compareNotesNewestFirst),
    [notesByIdMap, stepNotes],
  );
  // const serviceOrderNotes = useWorkOrderDetailsStore(state => state.workOrder?.WorkOrderDetails?.notes) || [];

  const navigateToNotes = () => {
    SubNavigation({
      to: NOTES,
      params: {
        sono: sono,
        custNo: custNo,
        customerName: customerName,
        action: Strings.WORKORDERNOTE,
        navFalsey: true,
        isDetailsNotes: true,
        interface_number: interfacenumber ? interfacenumber : sono,
        on_Press: Strings.WONOTES,
        assignmentId: assignmentId,
      },
      navigation: navigation,
    });
  }

    function mapSourceToTarget(sourceObj) {
    const noteData = sourceObj.data.note;
    const targetObj = {
      work_order_id: noteData.workorder_id,
      reference_id: noteData.reference_id,
      reference_type: noteData.reference_type,
      uuid_id: noteData.uuid_id,
      created_date: noteData.created_date,
      title: noteData.title,
      modified_date: noteData.modified_date,
      modified_by: noteData.modified_by,
      transaction_id: noteData.transaction_id,
      created_by: noteData.created_by,
      note: noteData.note,
      type: noteData.type,
      note_id: noteData.id,
      userDetails: noteData.userDetails,
    };
    return targetObj;
  }

  const handleNotesModal = () => {
    if (!canCreateWoNotes) return;
    setNoteModalVisible(!isNoteModalVisible);
  }
  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };
  const handleDetailsSelectedNoteId = noteId => {
    setSelectedNoteId2(noteId);
  };

  const handleDeletedNotePush = deletedNoteId => {
    deleteNoteById(deletedNoteId, sono);
  };

  const handleinstantNotePush = useCallback(
    (instantnote, isEdited) => {
      const noteData = instantnote?.data?.note;

      if (isEdited) {
        setSelectedNoteId2(MathTruncHandler(noteData?.id));
        // const updatedNoteList = serviceOrderNotes.map(note => {
        //   if (
        //     MathTruncHandler(note.note_id).toString() ===
        //     MathTruncHandler(noteData?.id).toString()
        //   ) {
        //     return {...note, note: noteData?.note};
        //   } else {
        //     return note;
        //   }
        // });

        // setServiceOrderNotes(updatedNoteList);
        upsertNotesById([mapSourceToTarget(instantnote)], sono);
      } else {
        setSelectedNoteId2(noteData?.id);
        // setServiceOrderNotes(prevNotes => [mappedNote, ...prevNotes]);
        upsertNotesById([mapSourceToTarget(instantnote)], sono);
      }
    },
    [notesByIdMap, sono],
  );

  if (!canViewWoNotes) {
    return null;
  }

  return (
    <>
      <Collapse
        key={`notes-${collapseStates[Strings.WODETAILSNOTES]}`}
        isExpanded={!collapseStates[Strings.WODETAILSNOTES]}
        onToggle={() => toggleCollapse(Strings.WODETAILSNOTES)}>
            <CollapseHeader>
              <View style={WoDetailsStyles.notes}>
                <Pressable
              testID={work_order_test_ids.work_order_details_notes_toggle}
              // Not accessible: it wraps the header's own icon buttons, and an accessible
              // container hides its children (and their testIDs) from iOS automation.
              accessible={false}
              accessibilityLabel={work_order_test_ids.work_order_details_notes_toggle}
              onPress={() => toggleCollapse(Strings.WODETAILSNOTES)}
                  style={WoDetailsStyles.collapseHeaderView}>
                  <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                    <View style={WoDetailsStyles.iconTxtView}>
                      <Pressable
                        testID={work_order_test_ids.work_order_details_notes}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_details_notes}
                        onPress={navigateToNotes}
                        >
                            <View style={WoDetailsStyles.mainSub}>
                          <BlackIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </View>
                      </Pressable>
                      <View style={{ flexShrink: 1 }}>
                        <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                          {nt('workOrders.details.notes', Strings.NOTES)}{' '}
                          {allNotes.length > 0 && `(${allNotes.length})`}
                        </Text>
                      </View>
                    </View>
                    {statusData?.complete_status == 1 || !canCreateWoNotes ? (
                      ''
                    ) : (
                      <>
                        <View>
                          <Pressable testID={work_order_test_ids.work_order_notes_add_icon}
                            accessible={true}
                            accessibilityLabel={work_order_test_ids.work_order_notes_add_icon}
                            onPress={handleNotesModal}
                            style={WoDetailsStyles.touchWrapper}>

                          <AddIconSvg
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                            {/* <Icon
                              name={Strings.ADDPLUS}
                              size={theme.iconSize.px25}
                              color={Colors.shadow}
                              style={WoDetailsStyles.iconView}
                            /> */}
                          </Pressable>
                        </View>
                      </>
                    )}
                  </View>
                </Pressable>
              </View>
            </CollapseHeader>
            <CollapseBody>
              {allNotes.length > 0 ? (
                allNotes
                  .map((item, index) => (
                    <NotesItem
                      key={`${item.reference_type}-${item.note_id}`}
                      item={item}
                      params={route.params}
                      action={false}
                      selectedNoteId={selectedNoteId2}
                      id={id}
                      isEdited={true}
                      when={i => handleDeletedNotePush(i)}
                      isDetailsNotes={true}
                      handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
                      handleinstantNotePush={handleinstantNotePush}
                      numberOfLinesTwo={false}
                      noteIdUrl={item.sono}
                      onReCreateNote={handleNotesModal}
                      index={index}
                    />
                  ))
              ) : (
                <EmptyListView message={Strings.NONOTES} />
              )}

            </CollapseBody>
          </Collapse>
      {isNoteModalVisible && (<AddEditNoteNewModal
        NoteModalVisible={isNoteModalVisible}
        handleNoteModal={toggleModal}
        sono={sono}
        interfacenumber={interfacenumber}
        custNo={custNo}
        customerName={customerName}
        work_order_workflow_id={0}
        workorder_step_id={0}
        action={Strings.WORKORDERNOTE}
        flag={true}
        isDetailsNotes={true}
        isWorkflowsAdd={true}
        newFigmaScreens={true}
        isdetailsDel={true}
        handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
        handleinstantNotePush={handleinstantNotePush}
        isEdited={false}
      />)}
    </>
  );
});

export default DetailNotesSection;

