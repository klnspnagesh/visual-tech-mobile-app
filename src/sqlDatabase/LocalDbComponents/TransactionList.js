import {View, Text, StyleSheet, FlatList, TouchableOpacity} from 'react-native';
import React from 'react';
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
  paddingValues,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {TEXTPLAIN, WINDOWWIDTH} from '../../utils/constants';

export default function TransactionList({item}) {
  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);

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
                    size={IconSizes.LARGE}
                    color={Colors.shadow}
                    style={WoDetailsStyles.iconStyle}
                  />
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                    }}>
                    <Text
                      style={{
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                        fontSize: FontsValues.MEDIUM,
                        color: Colors.grey12,
                        paddingLeft: paddingValues.PADDING_5,
                        marginTop: 1,
                      }}>
                      Transaction Id :
                    </Text>
                    <Text
                      style={{
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                        fontSize: FontsValues.MEDIUM,
                        color: Colors.blue7,
                        paddingLeft: paddingValues.PADDING_5,
                        marginTop: 1,
                      }}>
                      {item.transaction_id}
                    </Text>

                    {/* <Text
                      style={{
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                        fontSize: FontsValues.MEDIUM,
                        color: Colors.grey12,
                        paddingLeft: paddingValues.PADDING_5,
                        marginTop: 1,
                      }}>
                      Transaction Data :
                    </Text>
                    <Text
                      style={{
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                        fontSize: FontsValues.MEDIUM,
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
                  <Text
                    style={{
                      fontFamily: FontsFamily.SOFIAPROBOLD,
                      fontSize: FontsValues.MEDIUM,
                      color: Colors.grey12,
                      paddingLeft: paddingValues.PADDING_5,
                      marginTop: 1,
                    }}>
                    Server_Sync :
                  </Text>
                  <Text
                    style={{
                      fontFamily: FontsFamily.SOFIAPROBOLD,
                      fontSize: FontsValues.MEDIUM,
                      color: item.server_sync === 1 ? 'green' : 'red',
                      paddingLeft: paddingValues.PADDING_5,
                      marginTop: 1,
                    }}>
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
            }}>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.grey12,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                Table_Name :
              </Text>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.blue7,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                {item.table_name}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.grey12,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                Index_Id :
              </Text>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.blue7,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                {item.index_id}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.grey12,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                Transaction_Type :
              </Text>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.blue7,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                {item.transaction_type}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.grey12,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                Server_Id :
              </Text>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.blue7,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                {item.server_id}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
              }}>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.grey12,
                  paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                Transaction Data :
              </Text>
            </View>
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
              <Text
                style={{
                  width: 250,
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  fontSize: FontsValues.MEDIUM,
                  color: Colors.blue7,
                  // letterSpacing: 1,
                  // paddingLeft: paddingValues.PADDING_5,
                  marginTop: 1,
                }}>
                {item.transaction_data}
              </Text>
            </View>
          </View>
        </CollapseBody>
      </Collapse>
    </View>
  );
}

const styles = StyleSheet.create({});
