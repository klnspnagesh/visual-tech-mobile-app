import React, {useState, useEffect} from 'react';
import Voice from '@react-native-voice/voice';
import {View, Text, Button} from 'react-native';

const Library = () => {
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');

  useEffect(() => {
    // Set up voice recognition events when the component mounts
    Voice.onSpeechStart = onSpeechStartHandler;
    Voice.onSpeechRecognized = onSpeechRecognizedHandler;
    Voice.onSpeechResults = onSpeechResultsHandler;
    Voice.onSpeechError = onSpeechErrorHandler;

    return () => {
      // Clean up the voice recognition events when the component unmounts
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  // Event handlers for voice recognition
  const onSpeechStartHandler = e => {
    setIsListening(true);
  };

  const onSpeechRecognizedHandler = e => {
    // Handle recognition started event
  };

  const onSpeechResultsHandler = e => {
    const recognizedSpeech = e.value[0]; // Get the first recognized result
    setRecognizedText(recognizedSpeech);
    setIsListening(false);
  };

  const onSpeechErrorHandler = e => {
    setIsListening(false);
  };

  const startListening = async () => {
    try {
      await Voice.start('en-US'); // Start voice recognition with the specified locale
    } catch (e) {}
  };

  return (
    <View>
      <Text>Recognized Text: {recognizedText}</Text>
      <Button
        title={isListening ? 'Listening...' : 'Start Listening'}
        onPress={startListening}
        disabled={isListening}
      />
    </View>
  );
};

export default Library;
