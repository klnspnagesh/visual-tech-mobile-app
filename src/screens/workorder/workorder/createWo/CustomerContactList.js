import {Text, View, Image, FlatList} from 'react-native';
import React, {useState, useEffect} from 'react';
import CreateWoUiStyles from './CreateWoUiStyles';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';

const CONTACT_USER = require('../../../../assets/Images/ChatUser.png');
const CALL_USER = require('../../../../assets/Images/Call.png');
const CHAT_DETAILS = require('../../../../assets/Images/chatdetails.png');

const CustomerContactList = ({title, contData, isFocused}) => {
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
                style={CreateWoUiStyles.contactUserView}
              />
            </View>
            <View style={CreateWoUiStyles.contaxtMainView}>
              <Text style={CreateWoUiStyles.contactMainText}>{item.name}</Text>
              <Text style={CreateWoUiStyles.contactSubText}>
                {item.telephone}
              </Text>
              <Text style={CreateWoUiStyles.contactSubText}>{item.email}</Text>
            </View>
          </View>
          <View style={CreateWoUiStyles.contactComView}>
            <Image source={CALL_USER} style={CreateWoUiStyles.usrImg} />
            <Image
              source={CHAT_DETAILS}
              style={CreateWoUiStyles.chatViewsecond}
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
