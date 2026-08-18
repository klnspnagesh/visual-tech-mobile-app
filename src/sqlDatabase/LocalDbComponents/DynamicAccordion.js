import React, {useState, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import RNFS from 'react-native-fs';
import RNShare from 'react-native-share';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  JustifyContentProps,
  SearchDimensions,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { useFontSize } from '../../components/FontSizeContext';
import { SubNavigation } from '../../navigation/SubNavigation';
import { DYNAMICTABLEINFO } from '../../utils/constants';
import Search from '../../screens/workorder/search/Search';
import Strings from '../../utils/Strings';
import { local_db_test_ids } from '../../utils/AutomationTestId';

// SVG Icons
import AttachContentIcon from '../../assets/Images/AttachContent.svg';
import BrowseIcon from '../../assets/Images/Browse.svg';
import ContactsIcon from '../../assets/Images/Contacts.svg';
import DivisionIcon from '../../assets/Images/Division.svg';
import ManufacturerIcon from '../../assets/Images/Manufacturer.svg';
import MasterFieldIcon from '../../assets/Images/MasterField.svg';
import UUIDICON from '../../assets/Images/UUID.svg';
import TechnicianIcon from '../../assets/Images/Technician.svg';
import WoTypeIcon from '../../assets/Images/WoType.svg';
import TagIcon from '../../assets/Images/Tags.svg';
import WoEqptIcon from '../../assets/Images/WoEqpt.svg';
import PhoneIcon from '../../assets/Images/phone.svg';
import StatusIcon from '../../assets/Images/Status.svg';
import EyeIcon from '../../assets/Images/Eye.svg';
import NoteIcon from '../../assets/Images/Note.svg';
import StarIcon from '../../assets/Images/Star.svg';
import UserIcon from '../../assets/Images/user.svg';
import FormIcon from '../../assets/Images/Form.svg';
import WorkFlowWrenchIcon from '../../assets/Images/WorkFlowWrench.svg';
import WorkFlowStepChoiceIcon from '../../assets/Images/WorkflowStepChoice.svg';
import EquipmentIcon from '../../assets/Images/equipment.svg';
import UserCircleIcon from '../../assets/Images/UserCircle.svg';
import WorkordersIcon from '../../assets/Images/Workorders.svg';
import EqptTypeIcon from '../../assets/Images/EqptType.svg';
import NotebookIcon from '../../assets/Images/Notebook.svg';
import WoFlowStepIcon from '../../assets/Images/WorkflowFilled.svg';
import WoStepIcon from '../../assets/Images/StairsFilled.svg';

  const titleImageMap = {
  'Attachment': AttachContentIcon,
  'browse': BrowseIcon,
  'call Type': PhoneIcon,
  'Customer': UserCircleIcon,
  'Contact': ContactsIcon,
  'Division': DivisionIcon,
  'Equipment': EquipmentIcon,
  'Equipment Type': EqptTypeIcon,
  'master_Field': MasterFieldIcon,
  'master_Form': FormIcon,
  'manufacturer': ManufacturerIcon,
  'Note': NoteIcon,
  'Recent View': EyeIcon,
  'Reason': AttachContentIcon,
  'status': StatusIcon,
  'Sponsor': StarIcon,
  'sponsor_maintenance': AttachContentIcon,
  'Tags': TagIcon,
  'Technician': TechnicianIcon,
  'UUID': UUIDICON,
  'user': UserIcon,
  'Work Order': WorkordersIcon,
  'Work Order Step': WoStepIcon,
  'Work Order Type': WoTypeIcon,
  'Work Order Workflow': WorkFlowWrenchIcon,
  'Workflow': WorkFlowWrenchIcon,
  'Workflow Step Choice': WorkFlowStepChoiceIcon,
  'Workflow Step Table': WoFlowStepIcon,
  'WorkOrder Equipment': WoEqptIcon,
  'assignment': NotebookIcon,
};

const DynamicAccordion = ({ allTablesData, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const [searchQuery, setSearchQuery] = useState('');
  const [downloading, setDownloading] = useState(false);


  const tableNavigate = useCallback((item) => () =>
    SubNavigation({
      to: DYNAMICTABLEINFO,
      navigation: navigation,
      params: { info: item },
    }), [navigation]);

  const filteredData = useMemo(() => {
    const accordionData = [
      { id: 1,  title: 'Work Order',          content: allTablesData.Work_orders },
      { id: 2,  title: 'Tags',                content: allTablesData.Tags },
      { id: 3,  title: 'Equipment',           content: allTablesData.Equipments },
      { id: 4,  title: 'Customer',            content: allTablesData.Customers },
      { id: 5,  title: 'Attachment',          content: allTablesData.Attachments },
      { id: 6,  title: 'Note',               content: allTablesData.Notes },
      { id: 7,  title: 'Technician',          content: allTablesData.Technicians },
      { id: 8,  title: 'Work Order Workflow', content: allTablesData.Workorder_workflow },
      { id: 9,  title: 'Work Order Step',     content: allTablesData.work_order_step },
      { id: 10, title: 'Workflow',            content: allTablesData.work_Flows },
      { id: 11, title: 'Workflow Step Choice',content: allTablesData.workflow_step_choice },
      { id: 12, title: 'Workflow Step Table', content: allTablesData.workflow_step },
      { id: 13, title: 'Sponsor',             content: allTablesData.sponsor },
      { id: 14, title: 'Contact',             content: allTablesData.Contact },
      { id: 15, title: 'WorkOrder Equipment', content: allTablesData.Work_order_equipment },
      { id: 16, title: 'UUID',               content: allTablesData.UUID },
      { id: 17, title: 'assignment',          content: allTablesData.Assignment },
      { id: 18, title: 'manufacturer',        content: allTablesData.manufacturer },
      { id: 19, title: 'Equipment Type',      content: allTablesData.equipment_type },
      { id: 20, title: 'Division',            content: allTablesData.division },
      { id: 21, title: 'Work Order Type',     content: allTablesData.work_order_type },
      { id: 22, title: 'master_Form',         content: allTablesData?.master_form },
      { id: 23, title: 'call Type',           content: allTablesData?.calltype },
      { id: 24, title: 'browse',              content: allTablesData?.browse },
      { id: 25, title: 'reason',              content: allTablesData?.reason },
      { id: 26, title: 'Recent View',         content: allTablesData?.recent_view },
      { id: 27, title: 'status',              content: allTablesData?.status },
      { id: 28, title: 'user',               content: allTablesData?.user },
      { id: 29, title: 'master_Field',        content: allTablesData?.master_field },
      { id: 30, title: 'sponsor_maintenance', content: allTablesData?.sponsor_maintenance },
    ];
    const query = searchQuery.trim().toLowerCase();
    return [...accordionData]
      .sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()))
      .filter(item => item.title.toLowerCase().includes(query));
  }, [searchQuery, allTablesData]);

  const deepParseJSON = (value) => {
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (parsed !== null && typeof parsed === 'object') return deepParseJSON(parsed);
        return parsed;
      } catch {
        return value;
      }
    }
    if (Array.isArray(value)) return value.map(deepParseJSON);
    if (value !== null && typeof value === 'object') {
      const result = {};
      for (const key of Object.keys(value)) result[key] = deepParseJSON(value[key]);
      return result;
    }
    return value;
  };

  const handleDownload = async () => {
    setDownloading(true);
    await new Promise(resolve => setTimeout(resolve, 50));
    try {
      const parsed = deepParseJSON(allTablesData);
      const formatted = JSON.stringify(parsed, null, 2);
      const filePath = `${RNFS.CachesDirectoryPath}/logs_data.txt`;
      await RNFS.writeFile(filePath, formatted, 'utf8');
      setDownloading(false);
      await RNShare.open({
        url: `file://${filePath}`,
        type: 'text/plain',
        filename: 'logs_data.txt',
        failOnCancel: false,
      });
    } catch {
      setDownloading(false);
      Alert.alert('Error', 'Failed to download data.');
    }
  };

  const renderItem = useCallback(({ item }) => {
    const IconComponent = titleImageMap[item?.title] || AttachContentIcon;
    return (
      <View
        style={[
          styles.collapseHeaderView,
          {
            marginBottom: 10,
            borderRadius: 8,
            backgroundColor: '#fff',
            elevation: 2,
            overflow: 'hidden',
          },
        ]}>
        <Pressable
          testID={local_db_test_ids.dynamic_accordion_item(item?.id)}
          accessible={true}
          accessibilityLabel={local_db_test_ids.dynamic_accordion_item(item?.id)}
          onPress={tableNavigate(item)}>
          <View style={styles.mainView}>
            <View style={styles.subView}>
              {IconComponent ? (
                <IconComponent width={27} height={27} style={{ marginLeft: 6 }} />
              ) : (
                <Icon name="document-text-outline" size={24} color={Colors.blue7} />
              )}
              <Text style={styles.headerTextStyle(fontSize)}>
                {item?.title
                  ?.replace(/\s+/g, ' ')
                  ?.replace(/[-_]/g, ' ')
                  ?.replace(/^./, char => char.toUpperCase())}
              </Text>
            </View>
            <Icon
              name="chevron-forward-outline"
              size={increaseIconSize(IconSizes.SMALL, iconSize)}
              color={Colors.shadow}
            />
          </View>
        </Pressable>
      </View>
    );
  }, [tableNavigate]);

  return (
    <View style={{ flex: 1, paddingHorizontal: 10 }}>
        <View style={styles.searchRow}>
          <View style={styles.searchFlex}>
            <Search
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={Strings.SEARCH}
              borderWidth={1}
              borderColor={Colors.gray4}
              elevation={5}
              width={'100%'}
              height={SearchDimensions.HEIGHT}
              backgroundColor={Colors.white}
              inputStyle={styles.inputStyle}
              borderBottomWidth={4}
              borderBottomColor={Colors.shadowColor}
              isIconVisible={true}
            />
          </View>
          <Pressable
            testID={local_db_test_ids.dynamic_accordion_download}
            accessible={true}
            accessibilityLabel={local_db_test_ids.dynamic_accordion_download}
            onPress={handleDownload} disabled={downloading} style={styles.downloadBtn}>
            {downloading
              ? <ActivityIndicator size="small" color={Colors.blue7} />
              : <Icon name="cloud-download-outline" size={increaseIconSize(IconSizes.LARGE, iconSize)} color={Colors.blue7} />}
          </Pressable>
        </View>
      <View>
        <FlatList
          data={filteredData}
          keyExtractor={item => item.id.toString()}
          showsVerticalScrollIndicator={false}
          renderItem={renderItem}
          ListEmptyComponent={<Text style={styles.noResultText}>No Tables Found.</Text>}
          ListFooterComponent={<View style={{ marginBottom: 40 }} />}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  noResultText: {
    textAlign: 'center',
    color: '#666',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    marginTop: 20,
  },
  collapseHeaderView: {
    marginTop: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  headerTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    color: Colors.blue7,
    paddingLeft: 10,
    marginTop: 1,
  }),
  mainView: {
    padding: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
  },
  subView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  inputStyle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 15,
    height: 42,
    marginTop: 2,
  },
  searchRow: {
    marginTop: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  searchFlex: {
    flex: 1,
  },
  downloadBtn: {
    marginLeft: 8,
    padding: 6,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
});

export default DynamicAccordion;
