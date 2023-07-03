import {View, Text, FlatList, Image, TouchableOpacity} from 'react-native';
import React from 'react';
import {TechnicianListStyles} from './TechnicianListStyles';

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
  return (
    <View style={TechnicianListStyles.container}>
      <View style={TechnicianListStyles.headerStyle}>
        <Text
          style={TechnicianListStyles.cantactTextStyle(cantacts)}
          onPress={onClickCantacts}>
          Cantacts
        </Text>
        <Text
          style={TechnicianListStyles.groupsTextStyle(groups)}
          onPress={onClickGroups}>
          Groups
        </Text>
      </View>
      {cantacts && (
        <FlatList
          data={techList}
          renderItem={({item}) => (
            <View style={TechnicianListStyles.itemMainView}>
              <View style={TechnicianListStyles.avatarView}>
                <Image
                  source={AVATAR}
                  style={TechnicianListStyles.avatarStyle}
                />
              </View>
              <View style={TechnicianListStyles.contentView}>
                <View style={TechnicianListStyles.secondView}>
                  <Text style={TechnicianListStyles.nameStyle}>
                    {item.name}
                  </Text>
                  <TouchableOpacity onPress={() => addTechnicianFun(item)}>
                    <Image
                      source={ADD_BUTTON}
                      style={TechnicianListStyles.addButton}
                    />
                  </TouchableOpacity>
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
