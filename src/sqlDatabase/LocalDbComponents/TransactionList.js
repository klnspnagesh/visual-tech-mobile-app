import {View, Text, StyleSheet, TouchableOpacity, Image} from 'react-native';
import React, {useState} from 'react';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Strings from '../../utils/Strings';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  paddingValues,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import Clipboard from '@react-native-clipboard/clipboard';
import {WINDOWWIDTH} from '../../utils/constants';

const COPY_TEXT = require('../../assets/Images/copyIcon.png');

export default function TransactionList({item}) {
  console.log(item, 'asdasdasd>>>>>>>>>>>');
  const {fontSize, iconSize} = useFontSize();
  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);
  const [copiedText, setCopiedText] = useState('');

  const copyToClipboard = () => {
    Clipboard.setString(item?.transaction_data);
  };

  const fetchCopiedText = async () => {
    const text = await Clipboard.getString();
    setCopiedText(text);
  };

  const funExpand = expandname => {
    if (expandname === Strings.WODETAILSDETAILS) {
      setDetailsExpanded(!DetailsExpanded);
    }
  };
  const [expanded, setExpanded] = useState(false);

  const handleToggleExpand = () => {
    setExpanded(prev => !prev);
  };

  const transactionData =
    item?.table_name === 'attachment'
      ? item?.transaction_data?.substring(0, 100)
      : item?.transaction_data;

  const dataLines = transactionData?.split(/[\n,]+/) || [];
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: 'gray',
        padding: 2,
        borderRadius: 8,
        marginTop: 10,
        width: (WINDOWWIDTH * 92) / 100,
      }}>
      <TouchableOpacity
        onPress={handleToggleExpand}
        style={{paddingHorizontal: 10}}>
        <Text
          style={{
            fontFamily: FontsFamily.SOFIAPROMEDIUM,
            fontSize: FontsValues.LARGEMEDIUM,
            marginTop: 4,
            color: Colors.blue7,
          }}>
          {item?.server_id} / {item?.transaction_type}
        </Text>

        <Text numberOfLines={2}>Request Url: {item?.request_uri}</Text>
        <Text numberOfLines={2}>Status: {item?.server_sync}</Text>
        <Text numberOfLines={2}>Client Ip: {item?.client_id}</Text>
      </TouchableOpacity>

      {expanded && (
        <View style={{paddingHorizontal: 10}}>
          {dataLines.map((line, index) => (
            <Text
              key={index}
              style={[
                styles.transactionDataValue(fontSize),
                {marginBottom: 6, textAlign: 'left'},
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
  serverSyncValue: (fontSize, server_sync) => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: server_sync === 1 ? 'green' : 'red',
    paddingLeft: paddingValues.PADDING_5,
    marginTop: 1,
  }),
  transactionDataValue: fontSize => ({
    width: 250,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.blue7,
    marginTop: 1,
  }),
  transactionValue: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.blue7,
    paddingLeft: paddingValues.PADDING_5,
    marginTop: 1,
  }),
  transactionIdText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.grey12,
    paddingLeft: paddingValues.PADDING_5,
    marginTop: 1,
  }),

  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  copiedText: {
    marginTop: 10,
    color: 'red',
  },
});
