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

  const dataLines = transactionData?.split(/[\n,]+/) || [];

  const containerStyle = useMemo(
    () => ({
      borderWidth: 1,
      borderColor: 'gray',
      paddingHorizontal: 10,
      borderRadius: 8,
      marginTop: 10,
      backgroundColor: '#fff',
    }),
    [isLandscape, width],
  );

  return (
    <View style={containerStyle}>
      <TouchableOpacity onPress={handleToggleExpand}>
        <Text style={styles.titleText}>
          {item?.server_id} / {item?.transaction_type}
        </Text>

        <View style={styles.row}>
          <Text style={styles.labelText}>Request Url : </Text>
          <Text style={styles.valueText}>{item?.request_uri}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.labelText}>Status : </Text>
          <Text style={styles.valueText}>{item?.server_sync}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.labelText}>Client Id : </Text>
          <Text style={styles.valueText}>{item?.client_id}</Text>
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={{marginTop: 10}}>
          {dataLines.map((line, index) => (
            <Text
              key={index}
              style={[
                styles.transactionDataValue(fontSize),
                {marginBottom: 6},
              ]}>
              {line.trim()}
            </Text>
          ))}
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
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.darkGray,
  },
  valueText: {
    flexShrink: 1,
    flex: 1,
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPRO,
    color: '#000',
  },
  transactionDataValue: fontSize => ({
    width: '100%',
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    // color: Colors.blue7,
  }),
});
