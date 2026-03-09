import React, { memo, useCallback, useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import BlackIcon from '../../../../assets/Images/EditPencil.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import { IconSizes, increaseIconSize } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import { NOTES } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { WorkOrderTestIds } from '../../../../utils/AutomationTestId';
import NotesItem from '../../NotesItem';
import AddEditNoteNewModal from '../../../notes/AddEditNoteNewModal';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { useAssignmentNotes } from '../AssignSectionData/useAssignSplitData';

const DetailNotesSection = memo(({ route, navigation, id, assignmentId }) => {

  const { sono, interfacenumber, custNo, customerName } = route?.params || {};
  const noteIds = useWorkOrderListStore(
    state => state.assignments[assignmentId]?.noteIds
  );

  const notesByIdMap = useAssignmentNotes(assignmentId);
  // const serviceOrderNotes = useMemo(() => {
  //   if (!noteIds || !notesByIdMap) return [];
  //   return noteIds
  //     .map(noteId => notesByIdMap.find(note => String(note.note_id) === String(noteId)))
  //     .filter(note => note !== undefined);
  // }, [noteIds, notesByIdMap]);
  const upsertNotesById = useWorkOrderListStore(
    state => state.upsertNotesById
  );
  const deleteNoteById = useWorkOrderListStore(
    state => state.deleteNoteById
  );

  const {
        // serviceOrderNotes,
        // setServiceOrderNotes,
        statusData,
      } = useTabData();
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const [isNoteModalVisible, setNoteModalVisible] = useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const [prevStatus, setPrevStatus] = useState(route?.params?.jobStatus);
  const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
  const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
  // const serviceOrderNotes = useWorkOrderDetailsStore(state => state.workOrder?.WorkOrderDetails?.notes) || [];
  // const statusData = useWorkOrderDetailsStore(state => state.workOrder?.status) || {};
  // const serviceOrderNotes = woDetails?.notes || [];

  const navigateToNotes = () => {
    SubNavigation({
      to: NOTES,
      params: {
        sono: sono,
        jobStatus: statusData,
        custNo: custNo,
        customerName: customerName,
        action: Strings.WORKORDERNOTE,
        navFalsey: true,
        isDetailsNotes: true,
        interface_number: interfacenumber ? interfacenumber : sono,
        on_Press: Strings.WONOTES,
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
    setNoteModalVisible(!isNoteModalVisible);
  }
  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };
  const handleDetailsSelectedNoteId = noteId => {
    setSelectedNoteId2(noteId);
  };

  const handleDeletedNotePush = deletedNoteId => {
    // setServiceOrderNotes(prevNotes => {
    //   const updatedNotes = prevNotes.filter(
    //     note => parseInt(note.note_id) !== parseInt(deletedNoteId),
    //   );
    //   return updatedNotes;
    // });
    deleteNoteById(deletedNoteId);
  };

  const handleinstantNotePush = useCallback(
    (instantnote, isEdited) => {
      console.log(instantnote, 'instantnote in handleinstantNotePush');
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
        upsertNotesById([mapSourceToTarget(instantnote)]);
      } else {
        setSelectedNoteId2(noteData?.id);
        // setServiceOrderNotes(prevNotes => [mappedNote, ...prevNotes]);
        upsertNotesById([mapSourceToTarget(instantnote)]);
      }
    },
    [notesByIdMap],
  );


  return (
    <>
      <Collapse
        isExpanded={!collapseStates.contacts}
        onToggle={() => toggleCollapse('contacts')}>
            <CollapseHeader>
              <View style={WoDetailsStyles.notes}>
                <Pressable
              onPress={() => toggleCollapse('contacts')}
                  style={WoDetailsStyles.collapseHeaderView}>
                  <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                    <View style={WoDetailsStyles.Notes}>
                      <Pressable 
                        testID='woDetailsNotes'
                        onPress={navigateToNotes}>
                        <View
                          style={WoDetailsStyles.newVectorEqptIcon(iconSize)}>
                          <BlackIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </View>
                      </Pressable>
                      <View>
                        <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                          {Strings.NOTES}{' '}
                          {notesByIdMap &&
                            notesByIdMap.length > 0 &&
                            `(${notesByIdMap.length})`}
                        </Text>
                      </View>
                    </View>
                    {statusData?.complete_status == 1 ? (
                      ''
                    ) : (
                      <View>
                        <View style={WoDetailsStyles.communicationadd}>
                          <Pressable testID={WorkOrderTestIds.woNotesAddIcon}
                            onPress={handleNotesModal}>
                            <Icon
                              name={Strings.ADDPLUS}
                              size={increaseIconSize(IconSizes.LARGE, iconSize)}
                              color={Colors.shadow}
                              style={WoDetailsStyles.iconStyle}
                            />
                          </Pressable>
                        </View>
                      </View>
                    )}
                  </View>
                </Pressable>
              </View>
            </CollapseHeader>
            <CollapseBody>
              {notesByIdMap?.length > 0 ? (
                notesByIdMap
                  ?.map(n => ({ ...n, note_id: String(n.note_id) })) // normalize once
                  .sort((a, b) => b.note_id.localeCompare(a.note_id))
                  .slice(0, 3)
                  .map((item, index) => (
                    <NotesItem
                      key={item.id}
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
                      index={index}
                    />
                  ))
              ) : (
                <Text style={WoDetailsStyles.noeqptTxt(fontSize)}>
                  {Strings.NONOTES}
                </Text>
              )}

            </CollapseBody>
          </Collapse>
      {isNoteModalVisible && (<AddEditNoteNewModal
        NoteModalVisible={isNoteModalVisible}
        handleNoteModal={toggleModal}
        sono={sono}
        jobStatus={statusData}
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

