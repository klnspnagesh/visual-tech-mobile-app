import {ActivityIndicator, View} from 'react-native';
import React from 'react';
import {SMALL} from '../../utils/constants';
import NotesStyles from './notesStyles';

const NoteSaveLoader = () => {
  return (
    <View style={NotesStyles.saveMargin2}>
      <ActivityIndicator size={SMALL} />
    </View>
  );
};

export default NoteSaveLoader;
