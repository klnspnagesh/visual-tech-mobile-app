import React from 'react';
import { View, Text, TouchableOpacity, Alert, TextInput } from 'react-native';

const Library = () => {
  const [textInputValue1, setTextInputValue1] = React.useState('');
  const [textInputValue2, setTextInputValue2] = React.useState('');

  const handleTextInputChange1 = text => {
    setTextInputValue1(text);
  };

  const handleTextInputChange2 = text => {
    setTextInputValue2(text);
  };

  const handleCompleteWorkorder = () => {
    if (textInputValue1 !== '' && textInputValue2 !== '') {
      Alert.alert('Entered Data', `Input 1: ${textInputValue1}\nInput 2: ${textInputValue2}`);
    } else {
      Alert.alert('Incomplete Data', 'Please fill in all fields');
    }
  };

  return (
    <View>
      <Text>Workorder Form</Text>
      <TextInput
        onChangeText={handleTextInputChange1}
        value={textInputValue1}
        placeholder="Enter Data 1"
      />
      <TextInput
        onChangeText={handleTextInputChange2}
        value={textInputValue2}
        placeholder="Enter Data 2"
      />
      <TouchableOpacity onPress={handleCompleteWorkorder}>
        <Text>Complete Workorder</Text>
      </TouchableOpacity>
    </View>
  );
};

export default Library;
