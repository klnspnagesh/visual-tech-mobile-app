import React, {useState} from 'react';
import {View, TextInput, Text, Alert, StyleSheet} from 'react-native';

const Library = () => {
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState(false);
  const maxLength = 200;

  const handleChange = text => {
    if (text.length > maxLength) {
      text = text.slice(0, maxLength);
      if (!descriptionError) {
        Alert.alert(
          'Character Limit Exceeded',
          `You can only enter up to ${maxLength} characters.`,
        );
      }
      setDescriptionError(true);
    } else {
      setDescriptionError(false);
    }
    setDescription(text);
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={[styles.input, descriptionError && {borderColor: 'red'}]}
        multiline
        value={description}
        onChangeText={handleChange}
        placeholder="Enter description..."
      />
      <View style={styles.footer}>
        {descriptionError && (
          <Text style={styles.errorText}>Max 200 characters allowed</Text>
        )}
        <Text
          style={styles.charCount}>{`${description.length}/${maxLength}`}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    minHeight: 100,
    padding: 10,
    textAlignVertical: 'top',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  charCount: {
    fontSize: 12,
    color: '#888',
  },
  errorText: {
    fontSize: 12,
    color: 'red',
  },
});

export default Library;
