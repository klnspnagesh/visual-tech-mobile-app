import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  addWorkFlowNotesAsync,
  editWONotesAsync,
} from '../../services/NotesService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import NotesStyles from './notesStyles';
import {Status, NOTES} from '../../utils/constants';
import {IconSizes} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';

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
    action,
  } = route.params;
  const [discription, setDiscription] = useState('');
  const [title, setTitle] = useState('');
  const panelRef = useRef(null);
  const [prevStatus, setPrevStatus] = React.useState(route?.params?.jobStatus);

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    setPrevStatus(res?.WorkOrderDetails?.status);
  }, [sono, custNo]);

  useEffect(() => {
    getWorkOrdersDetails();
    setDiscription(flag ? '' : route.params?.item?.content);
    setTitle(route.params?.item?.title);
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
    const user = await getUserFromStorageAsync(Strings.EMPID);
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
          // Add note
          const response = await addWorkFlowNotesAsync(
            sono,
            work_order_workflow_id,
            workorder_step_id,
            user,
            requestBody,
          );
          console.log(response, 'AddNotesPage');
          const {data} = response;
          res = {
            data: {
              note: {
                id: data.id,
                last_modified: data.created_date,
                owner: data.created_by,
                owner_id: data.created_by,
                owner_avatar: null,
                title: data.title,
                workorder_id: data.workorder_id,
              },
            },
            reason: 'Request process is successful',
            success: true,
          };
          console.log(res, 'res');
        } else {
          const requestBody = {
            note: discription,
            title: title,
            technician: user,
          };
          // Edit note
          res = await editWONotesAsync(user, sono, item.id, requestBody);
        }
        console.log(action, navBack, "action: 'WORKFLOW_SETP_NOTE',");
        if (res?.success) {
          setDiscription('');
          setTitle('');
          Alert.alert(flag ? Strings.NOTEADDED : Strings.NOTEUPDATE);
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
                  // action: Strings.WORKORDERNOTE,
                  work_order_workflow_id: work_order_workflow_id,
                  workorder_step_id: workorder_step_id,
                  selectedNoteId: flag ? res?.data?.note?.id : item?.id,
                  action: action,
                },

                navigation: navigation,
              });
        }
      } catch (err) {
        // Handle error
      }
    } else {
      Alert.alert(error);
    }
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

        <TouchableOpacity onPress={addEditNoteFun}>
          <View style={NotesStyles.saveMargin2}>
            <Icon
              name={Strings.ADD}
              size={IconSizes.MEDIUM}
              color={flag ? Colors.shadow : Colors.red}
            />
          </View>
        </TouchableOpacity>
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
    </SafeAreaView>
  );
};

export default AddEditNote;
