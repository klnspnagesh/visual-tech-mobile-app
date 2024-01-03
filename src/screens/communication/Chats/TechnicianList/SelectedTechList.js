import {View, Text, FlatList, Image, TouchableOpacity} from 'react-native';
import React from 'react';
import {TechnicianListStyles} from './TechnicianListStyles';

const ADD_BUTTON = require('../../../../assets/Images/minus_main.png');
const AVATAR = require('../../../../assets/Images/UserCircle.png');

const SelectedTechList = ({techList, removeParticipant}) => {
  return (
    <View style={TechnicianListStyles.container}>
      <FlatList
        data={techList}
        renderItem={({item}) => (
          <View style={TechnicianListStyles.itemMainView}>
            <View style={TechnicianListStyles.avatarView}>
              <Image source={AVATAR} style={TechnicianListStyles.avatarStyle} />
            </View>
            <View style={TechnicianListStyles.contentView}>
              <View style={TechnicianListStyles.secondView}>
                <Text style={TechnicianListStyles.nameStyle}>{item.name}</Text>
                <TouchableOpacity onPress={() => removeParticipant(item)}>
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
    </View>
  );
};

export default SelectedTechList;
