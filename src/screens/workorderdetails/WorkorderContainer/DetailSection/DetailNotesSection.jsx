import React, { memo, useState } from 'react';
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

const DetailNotesSection = memo(({ route, navigation, id }) => {

  const { sono, interfacenumber, custNo, customerName } = route?.params || {};
  const {
        // serviceOrderNotes,
        setServiceOrderNotes,
        woDetails,
        setWoDetails,
        WoData,
        setWoData,
        WoTechinicians,
        setWoTechinicians,
        workOrderList,
        setWorkOrderList,
        getFlagForTabRender,
        resetFlagForTabRender,
        additionalFieldsRes,
        setAdditionalFieldsRes,
        contactDisplayObj,
        setcontactDisplayObj,
        statusData,
        additionalContacts,
        setAdditionalContacts,
        woScheduledDate,
        setwoScheduledDate,
        workodrDetailsTags,
        setworkodrDetailsTags,
        selectedItem,
        setSelectedItem,
        showHideFields,
        setShowHideFields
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
  const serviceOrderNotes = woDetails?.notes || [];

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


  const handleNotesModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  }
  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };
  const handleDetailsSelectedNoteId = noteId => {
    setSelectedNoteId2(noteId);
  };
  const handleinstantNotePush = (instantnote, isEdited) => {

  }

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
                                {serviceOrderNotes &&
                                  serviceOrderNotes.length > 0 &&
                                  `(${serviceOrderNotes.length})`}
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
                    {serviceOrderNotes?.length > 0 ? (
                      serviceOrderNotes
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

