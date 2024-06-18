import {ActivityIndicator, View} from 'react-native';
import React from 'react';
import {SMALL} from '../../utils/constants';
import NotesStyles from './notesStyles';

const NoteSaveLoader = () => {
  return (
    <View
      style={{
        // marginTop: 5,
        height: 22,
        width: 22,
        // backgroundColor: 'orange',
        // marginRight: 20,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
      <ActivityIndicator size={23} />
    </View>
  );
};

export default NoteSaveLoader;
