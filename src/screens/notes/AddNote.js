import React, {useRef} from 'react';
import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {addWONotesAsync} from '../../services/NotesService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import moment from 'moment';
import NotesStyles from '../notes/notesStyles';
import {Status} from '../../utils/constants';
import {IconSizes} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';

const AddNote = ({navigation, route}) => {
  const [Discription, setDiscription] = React.useState('');
  const [Title, setTitle] = React.useState('');
  const panelRef = useRef(null);

  const getStatusStyles = () => {
    let statusStyles = {};
    let statusLineStyle = {};
    if (route.params.jobStatus === Status.COMPLETED) {
      statusStyles = NotesStyles.statusComplited;
      statusLineStyle = NotesStyles.lineComplited;
    } else if (route.params.jobStatus === Status.IN_PROGRESS) {
      statusStyles = NotesStyles.statusInprgs;
      statusLineStyle = NotesStyles.lineInprgs;
    } else if (route.params.jobStatus === Status.TO_DO) {
      statusStyles = NotesStyles.statusTodo;
      statusLineStyle = NotesStyles.lineTodo;
    } else {
      statusStyles = NotesStyles.statusHold;
      statusLineStyle = NotesStyles.lineHold;
    }
    return {statusStyles, statusLineStyle};
  };
  const {statusStyles, statusLineStyle} = getStatusStyles();

  const addNoteFun = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    let Error = '';
    if (!Title) {
      Error = Strings.TITLEERROR;
    }

    if (!Discription) {
      Error = Strings.DESCRIPTIONERROR;
    }
    if (!Title && !Discription) {
      Error = Strings.TILEDESCRIPTIONERROR;
    }
    if (!Error) {
      const PresDate = new Date();
      const CreatDate = moment(PresDate).format(Strings.YYYYMMDDHHMMSS);

      const Input = {
        note: Discription,
        date_created: CreatDate,
        title: Title,
      };

      const {sono} = route.params;
      let res;

      try {
        res = await addWONotesAsync(user, sono, Input);
        if (res?.success) {
          setDiscription('');
          setTitle('');
          Alert.alert(Strings.NOTEADDED);
          navigation.goBack();
        }
      } catch (err) {}
    } else {
      Alert.alert(Error);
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
            value={Title}
            onChangeText={text => setTitle(text)}
            ref={panelRef}
            autoFocus={true}
            style={NotesStyles.noteTitleView}
          />
        </View>

        <TouchableOpacity onPress={() => addNoteFun()}>
          <View style={NotesStyles.saveMargin2}>
            <Icon
              name={Strings.ADD}
              size={IconSizes.MEDIUM}
              color={Colors.shadow}
            />
          </View>
        </TouchableOpacity>
      </View>
      <View style={NotesStyles.headerPadding}>
        <View style={NotesStyles.headerFlex}>
          <Text numberOfLines={1} style={NotesStyles.headerInfo}>
            {Strings.WORKORDER3 + `${route.params.sono}`}
          </Text>
          <Text
            numberOfLines={1}
            style={
              NotesStyles.headerNameInfo
            }>{` • ${route.params.customerName}.`}</Text>
        </View>
        <View>
          <Text
            numberOfLines={1}
            style={statusStyles}>{` ${route.params.jobStatus}`}</Text>
        </View>
      </View>
      <View style={statusLineStyle} />

      <View style={NotesStyles.descriptionView2}>
        <TextInput
          multiline={true}
          placeholder={Strings.NOTEDESC}
          value={Discription}
          onChangeText={text => setDiscription(text)}
          style={NotesStyles.descTxt}
        />
      </View>
    </SafeAreaView>
  );
};

export default AddNote;
