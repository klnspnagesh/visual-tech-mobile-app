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
import {theme} from '../../theme';
import {
  alignProps,
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { SubNavigation } from '../../navigation/SubNavigation';
import { DYNAMICTABLEINFO } from '../../utils/constants';
import Search from '../../screens/workorder/search/Search';
import Strings from '../../utils/Strings';
import EmptyListView from '../../components/molecules/EmptyListView';
import { local_db_test_ids } from '../../utils/AutomationTestId';
import { LOCAL_DB_TABLES, EXPORT_TABLES, fetchLocalTableRows } from './LocalDbTables';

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
import PartsIcon from '../../assets/Images/parts_Outline.svg';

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
  'AI Alias': TagIcon,
  'Estimate': NotebookIcon,
  'Estimate Equipment': WoEqptIcon,
  'Estimate Workflow': WorkFlowWrenchIcon,
  'Estimate Workflow Step': WoStepIcon,
  'Proposal': FormIcon,
  'Activity Line': TechnicianIcon,
  'Timesheet': StatusIcon,
  'Attachment Link': AttachContentIcon,
  'Link Relation': BrowseIcon,
  'Workflow Folder': WoFlowStepIcon,
  'Tag Maintenance': TagIcon,
  'Parts': PartsIcon,
};

const DynamicAccordion = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [downloading, setDownloading] = useState(false);

  // Only id + title go through navigation; DynamicTableInfo reads the rows itself.
  const tableNavigate = useCallback((item) => () =>
    SubNavigation({
      to: DYNAMICTABLEINFO,
      navigation: navigation,
      params: { info: { id: item.id, title: item.title } },
    }), [navigation]);

  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...LOCAL_DB_TABLES]
      .sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()))
      .filter(item => item.title.toLowerCase().includes(query));
  }, [searchQuery]);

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

  // Writes one table at a time so only that table is in memory, and yields between
  // tables so the spinner keeps moving. Output is the same JSON object as before.
  const handleDownload = async () => {
    setDownloading(true);
    await new Promise(resolve => setTimeout(resolve, 50));
    try {
      const filePath = `${RNFS.CachesDirectoryPath}/logs_data.txt`;
      await RNFS.writeFile(filePath, '{', 'utf8');
      for (let i = 0; i < EXPORT_TABLES.length; i++) {
        const table = EXPORT_TABLES[i];
        const rows = deepParseJSON(await fetchLocalTableRows(table));
        const formattedRows = JSON.stringify(rows, null, 2).replace(/\n/g, '\n  ');
        const separator = i === 0 ? '\n' : ',\n';
        await RNFS.appendFile(filePath, `${separator}  ${JSON.stringify(table.exportKey)}: ${formattedRows}`, 'utf8');
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      await RNFS.appendFile(filePath, '\n}', 'utf8');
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
                <IconComponent width={theme.iconSize.px27} height={theme.iconSize.px27} style={{ marginLeft: 6 }} />
              ) : (
                <Icon name="document-text-outline" size={theme.iconSize.base} color={Colors.blue7} />
              )}
              <Text style={styles.headerTextStyle}>
                {item?.title
                  ?.replace(/\s+/g, ' ')
                  ?.replace(/[-_]/g, ' ')
                  ?.replace(/^./, char => char.toUpperCase())}
              </Text>
            </View>
            <Icon
              name="chevron-forward-outline"
              size={theme.iconSize.sm}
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
              height={SearchDimensions.HEIGHT2}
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
              : <Icon name="cloud-download-outline" size={theme.iconSize.px25} color={Colors.blue7} />}
          </Pressable>
        </View>
      <View style={styles.listWrapper}>
        <FlatList
          data={filteredData}
          keyExtractor={item => item.id.toString()}
          showsVerticalScrollIndicator={false}
          renderItem={renderItem}
          ListEmptyComponent={<EmptyListView message={Strings.NO_TABLES_FOUND} />}
          ListFooterComponent={<View style={styles.listFooter} />}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  collapseHeaderView: {
    marginTop: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  headerTextStyle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.px19,
    color: Colors.blue7,
    paddingLeft: 10,
    marginTop: 1,
  },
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
  // No fixed height or Android font padding, so the text centres in the box.
  inputStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  searchRow: {
    marginTop: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  searchFlex: {
    flex: 1,
  },
  listWrapper: {
    flex: 1,
  },
  // Clears the floating action button so the last tile can scroll fully into view.
  listFooter: {
    height: 100,
  },
  downloadBtn: {
    marginLeft: 8,
    padding: 6,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
});

export default DynamicAccordion;
