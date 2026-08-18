import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  ScrollView,
  Alert,
  Platform,
  PermissionsAndroid,
  Pressable
} from 'react-native';
import React, {useState, useMemo} from 'react';
import {FontsFamily, FontsValues} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import JSONTree from 'react-native-json-tree';
import Icon from 'react-native-vector-icons/Ionicons';
import ShareIcon from '../../assets/Images/share.svg';
import RNFS from 'react-native-fs';
import RNShare from 'react-native-share';
import FileViewer from 'react-native-file-viewer';
import Orientation from 'react-native-orientation-locker';
import { local_db_test_ids } from '../../utils/AutomationTestId';

export default function TransactionList({item}) {
  const {fontSize} = useFontSize();
  const [expanded, setExpanded] = useState(false);
  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;

  const handleToggleExpand = () => setExpanded(prev => !prev);
  const itemId = item?.server_id ?? item?.client_id;

  const transactionData =
    item?.table_name === 'attachment'
      ? item?.transaction_data?.substring(0, 100)
      : item?.transaction_data;

  // 🧩 Utility: Sort object keys alphabetically
  function sortObjectKeys(obj) {
    if (Array.isArray(obj)) {
      return obj.map(sortObjectKeys);
    } else if (obj && typeof obj === 'object') {
      return Object.keys(obj)
        .sort()
        .reduce((acc, key) => {
          acc[key] = sortObjectKeys(obj[key]);
          return acc;
        }, {});
    }
    return obj;
  }

  const whiteTheme = {
    base00: Colors.white,
    base05: Colors.black,
    base0B: Colors.black,
    base0D: Colors.black,
  };

  // 🧩 Try parsing JSON safely
  let parsedItem = {};
  try {
    if (
      transactionData &&
      typeof transactionData === 'string' &&
      transactionData.trim().startsWith('{')
    ) {
      parsedItem = JSON.parse(transactionData);
    } else {
      parsedItem = {raw: transactionData};
    }
  } catch (e) {
    console.warn('Invalid JSON in transactionData:', e.message);
    parsedItem = {error: 'Invalid JSON', raw: transactionData};
  }
  const sortedItem = sortObjectKeys(parsedItem);

  const containerStyle = useMemo(
    () => (styles.containerView
    ),
    [isLandscape, width],
  );

  // 🧩 Clean object: remove empty/null/logo keys and format keys
  function cleanObject(obj) {
    if (Array.isArray(obj)) {
      return obj.map(cleanObject);
    } else if (obj && typeof obj === 'object') {
      return Object.keys(obj)
        .filter(key => {
          const val = obj[key];
          return (
            key !== 'logo' &&
            !(val && typeof val === 'object' && Object.keys(val).length === 0)
          );
        })
        .reduce((acc, key) => {
          const newKey = key.replace(/_/g, ' ');
          acc[newKey] = cleanObject(obj[key]);
          return acc;
        }, {});
    }
    return obj;
  }

  const cleanedItem = cleanObject(sortedItem);

  // 🧩 Convert JSON → CSV
  const jsonToCSV = obj => {
    const rows = [];
    function flatten(current, prefix = '') {
      Object.keys(current).forEach(key => {
        const value = current[key];
        const newKey = prefix ? `${prefix}.${key}` : key;
        if (typeof value === 'object' && value !== null) {
          flatten(value, newKey);
        } else {
          rows.push({key: newKey, value});
        }
      });
    }
    flatten(obj);
    const header = 'Key,Value';
    const body = rows.map(r => `"${r.key}","${r.value}"`).join('\n');
    return `${header}\n${body}`;
  };

  // ✅ Request storage permission
const requestStoragePermission = async () => {
  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      // Android 13+ (scoped storage)
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } else {
      // Android 12 and below
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
  }
  return true; // iOS doesn’t need storage permission
};

  // ✅ Export CSV & open file
  const handleExportCSV = async () => {
    try {
      const csvString = jsonToCSV(cleanedItem);
      const fileName = `transaction_${item?.server_id || Date.now()}.csv`;
      let filePath = '';

      if (Platform.OS === 'android') {
        const hasPermission = await requestStoragePermission();
        if (!hasPermission) {
          Alert.alert(
            'Permission Denied',
            'Storage permission is required to save the file.',
          );
          return;
        }

        const androidVersion = parseInt(Platform.Version, 10);

        if (androidVersion >= 30) {
          // Scoped storage limitation
          filePath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
          Alert.alert(
            'Notice',
            'File saved in app Documents folder (Android 11+ restriction).',
          );
        } else {
          filePath = `${RNFS.DownloadDirectoryPath}/${fileName}`;
        }
      } else {
        filePath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
      }

      await RNFS.writeFile(filePath, csvString, 'utf8');

      // Try to open
      try {
        await FileViewer.open(filePath);
      } catch {
        Alert.alert('File Saved', `File saved at:\n${filePath}`);
      }
    } catch (error) {
      console.error('Export CSV Error:', error);
      Alert.alert('Error', 'Failed to export CSV file.');
    }
  };

  const deepParseJson = (value) => {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (
        (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
        (trimmed.startsWith('[') && trimmed.endsWith(']'))
      ) {
        try { return deepParseJson(JSON.parse(trimmed)); } catch { return value; }
      }
      return value;
    }
    if (Array.isArray(value)) return value.map(deepParseJson);
    if (value !== null && typeof value === 'object')
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deepParseJson(v)]));
    return value;
  };

  const handleShare = async () => {
    try {
      Orientation.lockToPortrait();

      // Wait for orientation change and UI re-render
      await new Promise(resolve => setTimeout(resolve, 300));

      const formattedData = JSON.stringify(sortObjectKeys(deepParseJson(cleanedItem)), null, 2);
      const fileName = `transaction_${item?.server_id ?? item?.client_id ?? 'log'}.txt`;
      const filePath = `${RNFS.CachesDirectoryPath}/${fileName}`;
      await RNFS.writeFile(filePath, formattedData, 'utf8');

      await RNShare.open({
        url: `file://${filePath}`,
        type: 'text/plain',
        filename: fileName,
        failOnCancel: false,
      });

      Orientation.unlockAllOrientations();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to share data.');
      Orientation.unlockAllOrientations();
    }
  };


  return (
    <View style={containerStyle}>
      <Pressable
        testID={local_db_test_ids.transaction_list_toggle(itemId)}
        accessible={true}
        accessibilityLabel={local_db_test_ids.transaction_list_toggle(itemId)}
        onPress={handleToggleExpand}>
        <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
          <Text style={styles.titleText}>
            {item?.server_id} /{' '}
            <Text style={styles.titleText}>
              {item?.transaction_type === 'Add'
                ? 'Post'
                : item?.transaction_type === 'Edit'
                ? 'Put'
                : item?.transaction_type === 'Delete'
                ? 'Delete'
                : item?.transaction_type}
            </Text>
          </Text>

          <View style={{flexDirection: 'row'}}>
            <Pressable
              testID={local_db_test_ids.transaction_list_share(itemId)}
              accessible={true}
              accessibilityLabel={local_db_test_ids.transaction_list_share(itemId)}
              onPress={handleShare}
              style={{marginRight: 10, marginTop: 4}}>
              <ShareIcon width={22} height={22} />
            </Pressable>
            {/* <TouchableOpacity onPress={handleExportCSV} style={{marginTop: 4}}>
              <Icon name="download-outline" size={22} color={Colors.black} />
            </TouchableOpacity> */}
          </View>
        </View>

        <View style={styles.row}>
          <Text style={styles.labelText}>Request Url : </Text>
          <Text style={styles.valueText}>
            {
              item?.request_uri?.split(
                'https://vtapi-dev.azurewebsites.net/',
              )[1]
            }
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.labelText}>Status : </Text>
          <Text style={styles.valueText}>
            {item?.server_sync === 1 ? '200' : '500'}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.labelText}>Client Id : </Text>
          <Text style={styles.valueText}>{item?.client_id}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.labelText}>Table Name : </Text>
          <Text style={styles.valueText}>{item?.table_name}</Text>
        </View>
      </Pressable>
      {expanded && (
        <View style={{marginTop: 10, flex: 1}}>
          <ScrollView
            horizontal={false}
            contentContainerStyle={{
              width: width - 20,
              paddingHorizontal: 10,
            }}
            showsHorizontalScrollIndicator={false}>
            <JSONTree
              data={cleanedItem}
              invertTheme={false}
              theme={whiteTheme}
              hideRoot={true}
              shouldExpandNode={() => true}
              valueRenderer={(raw, value) => (
                <Text style={{ color: '#000' }}>{String(value)}</Text>
              )}
            />
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  titleText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.LARGEMEDIUM,
    marginTop: 4,
    color: Colors.blue7,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 5,
    alignItems: 'flex-start',
  },
  labelText: {
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.darkGray,
  },
  valueText: {
    flexShrink: 1,
    flex: 1,
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: '#000',
  },
  containerView: {borderWidth: 1,
      borderColor: '#e7dcdc',
      borderRadius: 8,
      marginTop: 10,
      backgroundColor: '#fff',
      elevation: 1,
      padding: 8,}
});
