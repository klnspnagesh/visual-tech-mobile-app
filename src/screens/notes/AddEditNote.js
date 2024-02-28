import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StyleSheet,
  Dimensions,
  Alert,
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
import {
  NOTES,
  Mediacenter_values,
  Varaitions,
  WINDOWWIDTH,
} from '../../utils/constants';
import {
  FlexProps,
  FontStyle,
  FontWeight,
  FontsFamily,
  FontsValues,
  IconNames,
  IconSizes,
  alignProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import NoteCannotBeSavedModal from './modals/NoteCannotBeSavedModal';
import NoteSaveLoader from './NoteSaveLoader';
import NoteDeleteModal from './modals/NoteDeteleModal';
import NotesHistoryModal from './modals/NotesHistoryModal';
import {HandleModeChange} from '../../utils/OrientationChange';
import {getStatusColor} from '../../utils/StatusColors';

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
    newFigmaScreens,
    when,
  } = route.params;
  const [NoteshistoryModal, setNoteshistoryModal] = React.useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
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

  let orientation = HandleModeChange();
  const getColor = () => {
    const color = getStatusColor(prevStatus);
    return color;
  };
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
          if (discription !== item.content) {
            const requestBody = {
              note: discription,
              title: title,
              technician: user,
            };
            res = await editWONotesAsync(user, sono, item.id, requestBody);
          } else {
            // Show alert
            Alert.alert('Please edit the note before saving.');
            setNoteLoading(false);
            return;
          }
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
      } catch (err) {}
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

        {newFigmaScreens && <View style={styles.noViewDisplay(orientation)} />}

        {newFigmaScreens ? (
          <View style={{}}>
            <Text style={styles.noteEditText}>{Strings.WOEDITNOTE}</Text>
          </View>
        ) : (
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
        )}

        <View style={styles.trashMainView}>
          {newFigmaScreens && (
            <TouchableOpacity onPress={() => setNoteDeleteModal(true)}>
              <View style={NotesStyles.saveMargin2}>
                <Icon
                  name={IconNames.TRASH}
                  size={IconSizes.MEDIUM}
                  color={flag ? Colors.shadow : Colors.gray1}
                />
              </View>
            </TouchableOpacity>
          )}
          {newFigmaScreens && (
            <TouchableOpacity onPress={() => setNoteshistoryModal(true)}>
              <View style={styles.bookIcon}>
                <Icon
                  name={IconNames.BOOK}
                  size={IconSizes.MEDIUM}
                  color={flag ? Colors.shadow : Colors.gray1}
                />
              </View>
            </TouchableOpacity>
          )}

          {!noteLoading ? (
            <TouchableOpacity onPress={addEditNoteFun}>
              <View style={styles.addIconNew}>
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
      </View>

      <View style={NotesStyles.headerPadding}>
        <View style={NotesStyles.headerFlex}>
          <Text numberOfLines={1} style={styles.headerWoText}>
            {`${Strings.WORKORDER3}${sono}`}
          </Text>
          <Text numberOfLines={1} style={styles.headerCustText}>
            {`• ${customerName}`}
          </Text>
        </View>
        <View>
          <Text style={[styles.jobStatusStyle, {color: getColor()}]}>
            {prevStatus}
          </Text>
        </View>
      </View>
      <View
        style={[
          styles.bottomLine(orientation),
          {borderBottomColor: getColor()},
        ]}
      />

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
      <NotesHistoryModal
        handleNotesHistoryModal={() => setNoteshistoryModal(!NoteshistoryModal)}
        handleModal={NoteshistoryModal}
        navigation={navigation}
        params={item}
        dateCreated={item?.date_created}
      />

      <NoteDeleteModal
        props={() => setNoteDeleteModal(!noteDeleteModal)}
        props3={noteDeleteModal}
        when={when}
        owner={item?.owner}
        noteId={item?.id}
        content={item?.content}
        navigation={navigation}
        navBack={true}
      />
    </SafeAreaView>
  );
};

export default AddEditNote;

const styles = StyleSheet.create({
  jobStatusStyle: {
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    marginTop: 8,
  },
  bottomLine: orientation => ({
    borderBottomWidth: 2,
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
  }),
  headerCustText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: FontsValues.SEMIMEDIUM,
    width: 150,
    display: FlexProps.FLEX,
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
    marginStart: 10,
  },
  headerWoText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: FontsValues.SEMIMEDIUM,
    display: FlexProps.FLEX,
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
  },
  addIconNew: {marginTop: 10, marginRight: 10},
  bookIcon: {marginTop: 11, marginRight: 22},
  trashMainView: {flexDirection: FlexProps.DIRECTIONROW},
  noteEditText: {
    marginTop: 10,
    color: Colors.black3,
    fontSize: FontsValues.SEMILARGE,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  noViewDisplay: orientation => ({
    display:
      orientation !== Strings.LANDSCAPE ? FlexProps.FLEX : FlexProps.NONE,
  }),
});
