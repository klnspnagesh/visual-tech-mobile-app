import {Text, View, Image, FlatList} from 'react-native';
import React, {useState, useEffect} from 'react';
import CreateWoUiStyles from './CreateWoUiStyles';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import {useFontSize} from '../../../../components/FontSizeContext';

const CONTACT_USER = require('../../../../assets/Images/ChatUser.png');
const CALL_USER = require('../../../../assets/Images/Call.png');
const CHAT_DETAILS = require('../../../../assets/Images/chatdetails.png');

const CustomerContactList = ({title, contData, isFocused}) => {
  const {fontSize, iconSize} = useFontSize();
  const contextData = WorkOrderUseContext();
  const [data, setData] = useState([]);

  useEffect(() => {
    setData(contData);
  }, [contData]);

  useEffect(() => {
    if (isFocused) {
      setData(contData);
    }
  }, [contData, isFocused]);

  const renderItem = ({item}) => (
    <View style={CreateWoUiStyles.custNameView}>
      {isFocused && (
        <View style={CreateWoUiStyles.custNameSubView}>
          <View style={CreateWoUiStyles.custSubView}>
            <View>
              <Image
                source={CONTACT_USER}
                style={CreateWoUiStyles.contactUserView(iconSize)}
              />
            </View>
            <View style={CreateWoUiStyles.contaxtMainView}>
              <Text style={CreateWoUiStyles.contactMainText(fontSize)}>
                {item.name}
              </Text>
              <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                {item.telephone}
              </Text>
              <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                {item.email}
              </Text>
            </View>
          </View>
          <View style={CreateWoUiStyles.contactComView}>
            <Image
              source={CALL_USER}
              style={CreateWoUiStyles.usrImg(iconSize)}
            />
            <Image
              source={CHAT_DETAILS}
              style={CreateWoUiStyles.chatViewsecond(iconSize)}
            />
          </View>
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      data={data}
      renderItem={renderItem}
      keyExtractor={item => item.id}
    />
  );
};

export default CustomerContactList;
