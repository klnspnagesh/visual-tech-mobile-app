import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
} from 'react-native';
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
import {TEXTPLAIN, WINDOWWIDTH} from '../../utils/constants';
import {useFontSize} from '../../components/FontSizeContext';
// import Clipboard from '@react-native-clipboard/clipboard';

const COPY_TEXT = require('../../assets/Images/copyIcon.png');

export default function TransactionList({item}) {
  console.log(item, 'linereaser');
  const {fontSize, iconSize} = useFontSize();
  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);
  const [copiedText, setCopiedText] = useState('');

  // const copyToClipboard = () => {
  //   Clipboard.setString(item?.transaction_data);
  // };

  // const fetchCopiedText = async () => {
  //   const text = await Clipboard.getString();
  //   setCopiedText(text);
  // };

  const funExpand = expandname => {
    if (expandname === Strings.WODETAILSDETAILS) {
      setDetailsExpanded(!DetailsExpanded);
    }
  };

  return (
    <View>
      <Collapse
        isExpanded={DetailsExpanded}
        onToggle={isExpanded => setDetailsExpanded(isExpanded)}>
        <CollapseHeader>
          <View style={{flex: 1, width: '100%'}}>
            <TouchableOpacity
              onPress={() => funExpand(Strings.WODETAILSDETAILS)}
              style={{flex: 1, width: '100%'}}>
              <View
                style={{
                  flex: 1,
                  width: '98%',
                  flexDirection: 'row',
                  justifyContent: 'center',
                }}>
                <View style={WoDetailsStyles.iconTxtView}>
                  <Icon
                    name={
                      DetailsExpanded
                        ? Strings.CHEVRONDOWNOUTLINE
                        : Strings.CHEVRONFORWARDOUTLINE
                    }
                    size={increaseIconSize(IconSizes.LARGE, iconSize)}
                    color={Colors.shadow}
                    style={WoDetailsStyles.iconStyle}
                  />
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                    }}>
                    <Text style={styles.transactionIdText(fontSize)}>
                      Transaction Id :
                    </Text>
                    <Text style={styles.transactionValue(fontSize)}>
                      {item.transaction_id}
                    </Text>

                    {/* <Text
                      style={{
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                        fontSize: increaseFontSize(FontsValues.MEDIUM,fontSize),
                        color: Colors.grey12,
                        paddingLeft: paddingValues.PADDING_5,
                        marginTop: 1,
                      }}>
                      Transaction Data :
                    </Text>
                    <Text
                      style={{
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                        fontSize: increaseFontSize(FontsValues.MEDIUM,fontSize),
                        color: Colors.blue7,
                        paddingLeft: paddingValues.PADDING_5,
                        marginTop: 1,
                      }}>
                      {item.transaction_data}
                    </Text> */}
                  </View>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                  }}>
                  <Text style={styles.transactionIdText(fontSize)}>
                    Server_Sync :
                  </Text>
                  <Text
                    style={styles.serverSyncValue(fontSize, item.server_sync)}>
                    {item.server_sync === 1 ? 'true' : 'false'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </CollapseHeader>
        <CollapseBody>
          <View
            style={{
              flex: 1,
              width: '98%',
              alignSelf: 'center',
              borderWidth: 1,
              paddingHorizontal: 10,
              paddingVertical: 10,
              position: 'relative',
            }}>
            <TouchableOpacity
              style={{position: 'absolute', zIndex: 100, top: 5, right: 5}}
              // onPress={() => {
              //   copyToClipboard();
              // }}
              >
              <Image
                source={COPY_TEXT}
                style={{
                  height: increaseIconSize(IconSizes.LARGE, iconSize),
                  width: increaseIconSize(IconSizes.LARGE, iconSize),
                }}
              />
            </TouchableOpacity>

            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text style={styles.transactionIdText(fontSize)}>
                Table_Name :
              </Text>
              <Text style={styles.transactionValue(fontSize)}>
                {item.table_name}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text style={styles.transactionIdText(fontSize)}>Index_Id :</Text>
              <Text style={styles.transactionValue(fontSize)}>
                {item.index_id}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text style={styles.transactionIdText(fontSize)}>
                Transaction_Type :
              </Text>
              <Text style={styles.transactionValue(fontSize)}>
                {item.transaction_type}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text style={styles.transactionIdText(fontSize)}>
                Server_Id :
              </Text>
              <Text style={styles.transactionValue(fontSize)}>
                {item.server_id}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text style={styles.transactionIdText(fontSize)}>
                Transaction Data :
              </Text>
            </View>
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
              <Text style={styles.transactionDataValue(fontSize)}>
                {item.table_name === 'attachment'
                  ? item.transaction_data.substring(0, 100)
                  : item.transaction_data}
              </Text>
            </View>
          </View>
        </CollapseBody>
      </Collapse>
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
    // letterSpacing: 1,
    // paddingLeft: paddingValues.PADDING_5,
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
