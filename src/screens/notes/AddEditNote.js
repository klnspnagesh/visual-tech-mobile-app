import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  addWorkFlowNotesAsync,
  editWONotesAsync,
} from '../../services/NotesService';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import NotesStyles from './notesStyles';
import {Status, NOTES, Mediacenter_values} from '../../utils/constants';
import {IconSizes} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import NoteCannotBeSavedModal from './modals/NoteCannotBeSavedModal';
import NoteSaveLoader from './NoteSaveLoader';

const AddEditNote = ({navigation, route}) => {
  const {
    sono,
    item,
    custNo,
    work_order_workflow_id,
    workorder_step_id,
    customerName,
    flag,
    navBack,
    equipmentId,
    isEquipmentNotes,
    isDetailsNotes,
    newNotePush,
    newHighlightedNoteIdPush,
    navigateTwoStop,
    handleDetailsSelectedNoteId,
  } = route.params;

  const [discription, setDiscription] = useState('');
  const [title, setTitle] = useState('');
  const panelRef = useRef(null);
  const [prevStatus, setPrevStatus] = React.useState(route?.params?.jobStatus);
  const [noteCannotBeSavedModal, setNoteCannotBeSavedModal] =
    React.useState(false);
  const [noteLoading, setNoteLoading] = React.useState(false);

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    setPrevStatus(res?.WorkOrderDetails?.status);
  }, [sono, custNo]);

  useEffect(() => {
    getWorkOrdersDetails();
    setDiscription(flag ? '' : route.params?.item?.content);
    setTitle(route.params?.item?.title);
    setNoteCannotBeSavedModal(false);
  }, [
    flag,
    route.params?.item?.content,
    route.params?.item?.title,
    getWorkOrdersDetails,
  ]);

  const getStatusStyles = () => {
    const statusStylesMap = {
      [Status.COMPLETED]: NotesStyles.statusComplited,
      [Status.IN_PROGRESS]: NotesStyles.statusInprgs,
      [Status.TO_DO]: NotesStyles.statusTodo,
    };
    const statusLineStyleMap = {
      [Status.COMPLETED]: NotesStyles.lineComplited,
      [Status.IN_PROGRESS]: NotesStyles.lineInprgs,
      [Status.TO_DO]: NotesStyles.lineTodo,
    };

    const statusStyles = statusStylesMap[prevStatus] || NotesStyles.statusHold;
    const statusLineStyle =
      statusLineStyleMap[prevStatus] || NotesStyles.lineHold;

    return {statusStyles, statusLineStyle};
  };

  const {statusStyles, statusLineStyle} = getStatusStyles();

  const addEditNoteFun = async () => {
    setNoteLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
    let error = '';

    if (flag && !title) {
      error = Strings.TITLEERROR;
    }

    if (!discription) {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!title && !discription) {
      error = Strings.TILEDESCRIPTIONERROR;
    }

    if (!error) {
      try {
        let res;
        if (flag) {
          const requestBody = {
            content: discription,
            title: title,
            technician: user,
          };
          const response = await addWorkFlowNotesAsync(
            0, //id
            equipmentId ? equipmentId : 0,
            user ? user : 0,
            sono ? sono : 0,
            work_order_workflow_id ? work_order_workflow_id : 0,
            workorder_step_id ? workorder_step_id : 0,
            0, //workflowid
            custNo ? custNo : 0,
            companyId ? companyId : 0,
            requestBody,
          );

          const {data} = response;

          res = {
            data: {
              note: {
                content: data?.notes,
                date_created: data?.modified_date,
                id: data?.id,
                owner: data?.created_by,
                owner_id: data?.created_by,
                title: data?.title,
                owner_avatar: null,
                workorder_id: data?.workorder_id,
                equipment_id: data?.equipment_id,
              },
            },
            reason: Mediacenter_values.Req_success,
            success: true,
          };
        } else {
          const requestBody = {
            note: discription,
            title: title,
            technician: user,
          };
          // Edit note

          res = await editWONotesAsync(user, sono, item.id, requestBody);
        }
        if (isEquipmentNotes) {
          if (res?.success) {
            [res.data.note.owner] = [res.data.note.owner_id];

            let target = {
              content: null,
              date_created: null,
              id: null,
              owner: null,
              title: null,
            };

            target.content = res?.data?.note?.content;
            target.date_created = res?.data?.note?.last_modified; // Assuming you want to use last_modified for date_created
            target.id = parseInt(res?.data?.note?.id, 10);
            target.owner = parseInt(res?.data?.note?.owner, 10);
            target.title = res?.data?.note?.title;

            newNotePush(target);
            newHighlightedNoteIdPush(target?.id);

            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else if (isDetailsNotes) {
          if (res?.success) {
            handleDetailsSelectedNoteId(+res?.data?.note?.id);
            await saveUserInLocalStorageAsync(
              +res?.data?.note?.id,
              'SelectedNoteId',
            );
            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else {
          if (res?.success) {
            setDiscription('');
            setTitle('');
            navBack
              ? SubNavigation({
                  navigation: navigation.goBack(),
                })
              : SubNavigation({
                  to: NOTES,
                  params: {
                    sono: sono,
                    jobStatus: prevStatus,
                    custNo: custNo,
                    customerName: customerName,
                    action: Strings.WORKORDERNOTE,
                    work_order_workflow_id: work_order_workflow_id,
                    workorder_step_id: workorder_step_id,
                    selectedNoteId: flag ? res?.data?.note?.id : item?.id,
                    navigateTwoStop: navigateTwoStop,
                    // action: action,
                  },

                  navigation: navigation,
                });
          }
        }
      } catch (err) {
        // Handle error
      }
    } else {
      setNoteCannotBeSavedModal(true);
    }
    setNoteLoading(false);
  };

  return (
    <SafeAreaView style={NotesStyles.mainView}>
      <View style={NotesStyles.headerView}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <View style={NotesStyles.arrowMargin3}>
            <Icon
              name={Strings.ARROWBACK}
              size={IconSizes.MEDIUM}
              color={Colors.shadow}
            />
          </View>
        </TouchableOpacity>

        <View style={NotesStyles.titleMargin}>
          <TextInput
            placeholder={Strings.NOTETITLE}
            value={title}
            onChangeText={setTitle}
            ref={panelRef}
            autoFocus={true}
            style={NotesStyles.noteTitleView}
          />
        </View>

        {!noteLoading ? (
          <TouchableOpacity onPress={addEditNoteFun}>
            <View style={NotesStyles.saveMargin2}>
              <Icon
                name={Strings.ADD}
                size={IconSizes.MEDIUM}
                color={flag ? Colors.shadow : Colors.gray1}
              />
            </View>
          </TouchableOpacity>
        ) : (
          <NoteSaveLoader />
        )}
      </View>
      <View style={NotesStyles.headerPadding}>
        <View style={NotesStyles.headerFlex}>
          <Text numberOfLines={1} style={NotesStyles.headerInfo}>
            {`${Strings.WORKORDER3}${sono}`}
          </Text>
          <Text numberOfLines={1} style={NotesStyles.headerNameInfo}>
            {` • ${customerName}.`}
          </Text>
        </View>
        <View>
          <Text numberOfLines={1} style={statusStyles}>
            {` ${prevStatus}`}
          </Text>
        </View>
      </View>
      <View style={statusLineStyle} />

      <View style={NotesStyles.descriptionView2}>
        <TextInput
          multiline={true}
          placeholder={Strings.NOTEDESC}
          value={discription}
          onChangeText={setDiscription}
          style={NotesStyles.descTxt2}
        />
      </View>
      <NoteCannotBeSavedModal
        props={() => setNoteCannotBeSavedModal(false)}
        props3={noteCannotBeSavedModal}
        navigation={navigation}
      />
    </SafeAreaView>
  );
};

export default AddEditNote;
