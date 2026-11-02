import {View, Text, FlatList, Image, Pressable} from 'react-native';
import React from 'react';
import {TechnicianListStyles} from './TechnicianListStyles';
import {useFontSize} from '../../../../components/FontSizeContext';
import { communication_test_ids } from '../../../../utils/AutomationTestId';

const ADD_BUTTON = require('../../../../assets/Images/AddMain.png');
const AVATAR = require('../../../../assets/Images/UserCircle.png');

const TechnicianList = ({
  techList,
  cantacts,
  groups,
  onClickCantacts,
  onClickGroups,
  addTechnicianFun,
}) => {
  const {fontSize, iconSize} = useFontSize();

  return (
    <View style={TechnicianListStyles.container}>
      <View style={TechnicianListStyles.headerStyle}>
        <Text
          testID={communication_test_ids.chat_contacts_tab}
          accessible={true}
          accessibilityLabel={communication_test_ids.chat_contacts_tab}
          style={TechnicianListStyles.cantactTextStyle(cantacts, fontSize)}
          onPress={onClickCantacts}>
          Contacts
        </Text>
        <Text
        testID={communication_test_ids.chat_groups_tab}
        accessible={true}
        accessibilityLabel={communication_test_ids.chat_groups_tab}
          style={TechnicianListStyles.groupsTextStyle(groups, fontSize)}
          onPress={onClickGroups}>
          Groups
        </Text>
      </View>
      {cantacts && (
        <FlatList
          data={techList}
          renderItem={({item}) => (
            <View style={TechnicianListStyles.itemMainView}>
              <View style={TechnicianListStyles.avatarView(iconSize)}>
                <Image
                  source={AVATAR}
                  style={TechnicianListStyles.avatarStyle(iconSize)}
                />
              </View>
              <View style={TechnicianListStyles.contentView}>
                <View style={TechnicianListStyles.secondView}>
                  <Text style={TechnicianListStyles.nameStyle(fontSize)}>
                    {item.name}
                  </Text>
                  <Pressable
                    testID={communication_test_ids.chat_add_technician_item(item?.id ?? item?.technician_code)}
                    accessible={true}
                    accessibilityLabel={communication_test_ids.chat_add_technician_item(item?.id ?? item?.technician_code)}
                    onPress={() => addTechnicianFun(item)}>
                    <Image
                      source={ADD_BUTTON}
                      style={TechnicianListStyles.addButton(iconSize)}
                    />
                  </Pressable>
                </View>
                <View style={TechnicianListStyles.bottomLine} />
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
};

export default TechnicianList;
