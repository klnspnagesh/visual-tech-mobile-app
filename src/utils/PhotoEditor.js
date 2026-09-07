import { NativeModules, Platform } from 'react-native';

const { PhotoEditor } = NativeModules;

export const openPhotoEditor = async (imagePath) => {
  try {
    if (!imagePath) {
      throw new Error('Image path is required');
    }

    // Handle file:// prefix
    let path = imagePath;
    if (path.startsWith('file://')) {
      path = path.substring(7);
    }

    if (Platform.OS === 'android') {
      const result = await PhotoEditor.openEditor(path);

      return {
        imagePath: result.imagePath,
        strokes: result.strokes ? JSON.parse(result.strokes) : [],
        edited: true,
        isCropped: result.isCropped || false,
        cropWidth: result.cropWidth || 0,
        cropHeight: result.cropHeight || 0,
      };
    } else if (Platform.OS === 'ios') {
      const result = await PhotoEditor.openEditor(path);
      return {
        imagePath: result.imagePath,
        strokes: result.strokes ? JSON.parse(result.strokes) : [],
        edited: true,
        isCropped: result.isCropped || false,
        cropWidth: result.cropWidth || 0,
        cropHeight: result.cropHeight || 0,
      };
    }
  } catch (error) {
    if (!error?.message?.toLowerCase().includes('cancel')) {
      console.error('Photo editor error:', error);
    }
    throw error;
  }
};

export default PhotoEditor;
