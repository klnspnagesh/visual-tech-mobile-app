import React, {useState} from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import Workorderstyles from '../workorder/WorkorderStyles';
import Search from './Search';
import Loader from '../../../utils/Loader';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {SearchDimensions} from '../../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import {TagSearchStyles} from './TagSearchStyles';
import {getStatusColor} from '../../../utils/StatusColors';
import CustomText from '../../../components/atoms/CustomText';
import {getTagsAsync} from '../../../services/TagService';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {useFontSize} from '../../../components/FontSizeContext';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { reusable_component_test_ids } from '../../../utils/AutomationTestId';
import { Varaitions } from '../../../utils/constants';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {TAG_SEARCH_TOUR_ID, TAG_SEARCH_WALKTHROUGH_STEPS} from './TagSearchWalkthrough';
import {useRenamedText} from '../../../Hooks/usePageNames';
const FilterMain = '../../../assets/Images/Calender.png';
const BackArrow = '../../../assets/Images/BackArrow.png';

const TagSearch = ({navigation, route}) => {
  const {fontSize, iconSize} = useFontSize();
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();

  const [searchResults, setsearchResults] = useState([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = useState('');
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const searchTourRef = useWalkthroughTarget(TAG_SEARCH_TOUR_ID, 'search');

  const showDatePicker = () => {
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = date => {
    setSelectedDate(date.toLocaleDateString());
    hideDatePicker();
  };

  let orientation = HandleModeChange();

  function separateIdsFromTags(tags) {
    const ids = tags.reduce(
      (acc, tag) => {
        acc.workorder_workflow_ids.includes(tag.workorder_workflow_id) ||
          acc.workorder_workflow_ids.push(tag.workorder_workflow_id);
        acc.work_order_ids.includes(tag.work_order_id) ||
          acc.work_order_ids.push(tag.work_order_id);
        acc.equipment_ids.includes(tag.equipment_id) ||
          acc.equipment_ids.push(tag.equipment_id);
        return acc;
      },
      {
        workorder_workflow_ids: [],
        work_order_ids: [],
        equipment_ids: [],
      },
    );

    return ids;
  }

  const getTags = React.useCallback(async textSearch => {
    setSearch(textSearch);
    setLoading(true);
    if (textSearch.length > 3) {
      try {
        const res = await getTagsAsync(textSearch);

        setsearchResults(res);
      } catch (error) {}
    } else {
      setsearchResults();
    }
    setLoading(false);
  }, []);
  return (
    <View style={Workorderstyles.mainView}>
      <View style={TagSearchStyles.searchHeaderView}>
        <View style={TagSearchStyles.imgView}>
          <Pressable testID={reusable_component_test_ids.tag_search_back_button} onPress={() => navigation.goBack()}>
            <Image
              source={require(BackArrow)}
              style={TagSearchStyles.img(iconSize)}
            />
          </Pressable>
          <Text
            style={TagSearchStyles.text(fontSize)}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {Strings.TAGSEARCH}
          </Text>
          <View style={TagSearchStyles.imgView2}>
            <Pressable
              testID={reusable_component_test_ids.tag_search_date_filter_icon}
              accessible={true}
              accessibilityLabel={reusable_component_test_ids.tag_search_date_filter_icon}
              onPress={showDatePicker}>
              <Image
                source={require(FilterMain)}
                style={TagSearchStyles.img2(iconSize)}
                color={Colors.shadow}
              />
            </Pressable>
            <DateTimePickerModal
              isVisible={isDatePickerVisible}
              mode="date"
              modalPropsIOS={styles.modalPropsIOS}
              backdropStyleIOS={styles.backdropStyleIOS}
              pickerStyleIOS={styles.pickerStyleIOS}
              pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
              pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
              onConfirm={handleConfirm}
              onCancel={hideDatePicker}
              display="inline"
            />
          </View>
        </View>
        <View style={TagSearchStyles.borderLine(orientation)} />
      </View>

      {/* Block wrapper in the screen's column, for the page tour only. */}
      <View ref={searchTourRef} collapsable={false}>
        <Search
          onChangeText={text => getTags(text)}
          placeholder="Enter Search"
          value={search}
          width={SearchDimensions.WIDTH}
          height={42}
          backgroundColor={Colors.white}
          borderWidth={1}
          borderColor={Colors.gray4}
          // elevation={5}
          inputStyle={styles.tagsearchInput}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible
          isSearch="GLOBAL_SEARCH"
        />
      </View>

      {loading ? (
        <Loader />
      ) : searchResults?.length > 0 ? (
        <ScrollView style={{backgroundColor: 'white'}}>
          <View style={styles.searchresultsView}>
            {/* Display work orders */}
            {searchResults.workOrders?.map((it, index) => (
              <View key={`workOrder-${index}`} style={{paddingHorizontal: 10}}>
                <Text style={TagSearchStyles.resultTitle}>
                  {rt('Work Order #')}{it.work_order_id}
                </Text>
                <Text>{rt('Customer Id:')} {it.customer_id}</Text>
                <Text>Note: {it.note}</Text>
              </View>
            ))}

            {/* Display equipments */}
            {searchResults.equipments?.map((eqpt, index) => (
              <View
                key={`equipment-${index}`}
                style={TagSearchStyles.resultContainer}>
                <Text style={TagSearchStyles.resultTitle}>
                  {rt('Equipment # :')}{eqpt.manufacturer_id}
                </Text>
                <Text>Model #: {eqpt.model_number}</Text>
                <Text>Serial #: {eqpt.serial_number}</Text>
                <Text>Note: {eqpt.note}</Text>
              </View>
            ))}

            {/* Display workflows */}
            {searchResults.workflow?.map((woflow, index) => (
              <View
                key={`workflow-${index}`}
                style={TagSearchStyles.resultContainer}>
                <Text style={TagSearchStyles.resultTitle}>{woflow.name}</Text>
                <Text>Description: {woflow.description}</Text>
                <Text>Note: {woflow.note}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <View style={TagSearchStyles.searchIsEmptyView}>
          <CustomText
            txtStyle={TagSearchStyles.tagSearchMsg(fontSize)}
            text={Strings.TAGSEARCHEMPTYMSG}
          />
        </View>
      )}
      <Walkthrough
        tourId={TAG_SEARCH_TOUR_ID}
        steps={TAG_SEARCH_WALKTHROUGH_STEPS}
        ready={!loading}
      />
    </View>
  );
};

export default TagSearch;

const styles = StyleSheet.create({
  pickerComponentStyleIOS: (orientation)=>({height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',  }),
  pickerContainerStyleIOS: (orientation)=>({flexDirection:
                            orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
                               justifyContent: 'center',marginTop:Platform.OS === 'ios' && orientation === Varaitions.LANDSCAPE  &&'10%'}),
  pickerStyleIOS: {alignSelf: 'center',
                               alignItems: 'center',
                               justifyContent: 'center',  },
  backdropStyleIOS: {width:'auto',  },
  modalPropsIOS: {supportedOrientations: ['portrait',
     'landscape'] ,  },
  tagsearchInput: {
    fontFamily: theme.fontFamily.medium,
    height: 42,
    lineHeight: 20, // Adjust as needed
    paddingVertical: 0,
    borderBottomColor: Colors.shadowColor,
  },
  searchresultsView: {
    flex: 1,
    marginTop: 10,
    width: '95%',
    borderWidth: 1,
    borderColor: 'black',
    alignSelf: 'center',
    borderRadius: 4,
  },
});
