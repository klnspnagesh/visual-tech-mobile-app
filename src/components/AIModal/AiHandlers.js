import { Alert } from 'react-native';
import { GoogleGenAI } from '@google/genai';
import { getLicense, initLicenseCache } from '../../screens/login/pinStore';
import Strings from '../../utils/Strings';
import { getAiNotesApiHandler} from '../../services/AuthService';

export const aiFunction = async (aiNote, setMessageModalVisible, setShowMessage) => {
  const  aiResponseNote = await getAiNotesApiHandler(aiNote)
  return aiResponseNote || ""
  if (!secretKeys?.aiKey) {
    Alert.alert(`Something went wrong`
    );
    return null;
  }

  const ai = new GoogleGenAI({
    apiKey,
  });

  let prompt = '';

  if (aiNote && aiNote.trim() !== '') {
    const aiObject = { Note: aiNote };
    prompt = `
      I will give you a JSON and I need you to paraphrase each field, avoiding bad words.
      The response must be only a JSON.
      This is the JSON: ${JSON.stringify(aiObject)}
    `;
  } else {
    setShowMessage(Strings.AINOTE);
    setMessageModalVisible(true);
    return null;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
    });

    const raw = response.text?.trim() ?? '';

    if (!raw) {
      throw new Error('Empty AI response received.');
    }

    const fencedMatch = raw.match(/```json\s*([\s\S]*?)\s*```/i);
    const jsonString = fencedMatch ? fencedMatch[1] : raw.replace(/(^`|`$)/g, '');

    const data = JSON.parse(jsonString);
    return data['Note'];
  } catch (error) {
    console.error('AI generation error:', error);

    // Handle known API key or network issues
    if (error.message?.includes('401') || error.message?.includes('403')) {
      Alert.alert(
        'API Key Error',
        'Your Google AI API key is invalid or has expired. Please verify your key in Environment settings.'
      );
    } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
      Alert.alert(
        'Network Error',
        'Unable to reach Google AI service. Please check your internet connection.'
      );
    } else {
      Alert.alert(
        'AI Error',
        error?.message
          ? `Something went wrong: ${error.message}`
          : 'Failed to generate AI response. Please try again.'
      );
    }

    return null;
  }
};
