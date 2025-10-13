import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import React, {useState, useMemo} from 'react';
import {FontsFamily, FontsValues, increaseFontSize} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import JSONTree from 'react-native-json-tree'

export default function TransactionList({item}) {
  const {fontSize} = useFontSize();
  const [expanded, setExpanded] = useState(false);
  const {width, height} = useWindowDimensions();

  const isLandscape = width > height;

  const handleToggleExpand = () => setExpanded(prev => !prev);

  const transactionData =
    item?.table_name === 'attachment'
      ? item?.transaction_data?.substring(0, 100)
      : item?.transaction_data;
      
      
  function sortObjectKeys(obj) {
    if (Array.isArray(obj)) {
      return obj.map(sortObjectKeys); // sort inside array elements too
    } else if (obj && typeof obj === 'object') {
      return Object.keys(obj)
        .sort()
        .reduce((acc, key) => {
          acc[key] = sortObjectKeys(obj[key]);
          return acc;
        }, {});
    }
    return obj; // primitive values (string, number, etc.)
  }
const whiteTheme = {
  base00: Colors.white, // background
  base01: Colors.white,
  base02: Colors.white,
  base03: Colors.black, // faint text
  base04: Colors.black,
  base05: Colors.black, // normal text
  base06: Colors.black,
  base07: Colors.black,
  base08: Colors.black,
  base09: Colors.black,
  base0A: Colors.black,
  base0B: Colors.black,
  base0C: Colors.black,
  base0D: Colors.black,
  base0E: Colors.black,
  base0F: Colors.black,
};

  let parsedItem = {};
  try {
    if (
      transactionData &&
      typeof transactionData === 'string' &&
      transactionData.trim().startsWith('{')
    ) {
      parsedItem = JSON.parse(transactionData);
    } else {
      parsedItem = { raw: transactionData };
    }
  } catch (e) {
    console.warn('Invalid JSON in transactionData:', e.message);
    parsedItem = { error: 'Invalid JSON', raw: transactionData };
  }
  const sortedItem = sortObjectKeys(parsedItem);

  const containerStyle = useMemo(
    () => ({
      borderWidth: 1,
      borderColor: '#e7dcdc',
      paddingHorizontal: 10,
      borderRadius: 8,
      marginTop: 10,
      backgroundColor: '#fff',
      elevation: 1,
      borderBottomWidth: 1,
      padding: 8,
    }),
    [isLandscape, width],
  );
   

  function cleanObject(obj) {
  if (Array.isArray(obj)) {
    return obj.map(cleanObject);
  } else if (obj && typeof obj === 'object') {
    return Object.keys(obj)
      .filter(key => {
        const val = obj[key];
        // remove empty objects or null/undefined
        return !(val && typeof val === 'object' && Object.keys(val).length === 0);
      })
      .reduce((acc, key) => {
        const newKey = key.replace(/_/g, ' '); // replace underscores with space
        acc[newKey] = cleanObject(obj[key]);
        return acc;
      }, {});
  }
  return obj; // primitive value
}


  const cleanedItem = cleanObject(sortedItem);

  return (
    <View style={containerStyle}>
      <TouchableOpacity onPress={handleToggleExpand}>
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
      </TouchableOpacity>
      {expanded && (
        <View style={{ marginTop: 10, backgroundColor: 'white', }}>
          <JSONTree data={cleanedItem} invertTheme={false} theme={whiteTheme} hideRoot={true} shouldExpandNode={() => true} />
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
  transactionDataValue: fontSize => ({
    width: '100%',
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    // color: Colors.blue7,
  }),
});
