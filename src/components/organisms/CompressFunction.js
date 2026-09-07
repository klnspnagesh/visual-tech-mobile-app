import {Video} from 'react-native-compressor';
import ImageResizer from 'react-native-image-resizer';
import RNFS from 'react-native-fs';
import {imagequality} from '../../utils/constants';

// NOTE: image compression uses react-native-image-resizer, NOT
// react-native-compressor's Image.compress. The latter's manual/auto handler
// raises an uncaught Objective-C NSException on iOS for some images, which
// aborts the app (SIGABRT) and cannot be caught by JS try/catch. ImageResizer
// rejects its promise on failure instead. react-native-image-resizer quality is
// 0–100, whereas react-native-compressor used a 0–1 scale.

export const compressImagefun = async filepath => {
  // Re-encode at reduced quality without downscaling — pass large max dimensions
  // so ImageResizer keeps the original size (it only ever scales down to fit).
  const result = await ImageResizer.createResizedImage(
    filepath,
    10000,
    10000,
    'JPEG',
    Math.round(imagequality.CompressQuality * 100),
    0,
  );

  const base64Compressed = await RNFS.readFile(result.path, 'base64');
  return {base64: base64Compressed, compressedUri: result.uri};
};

export const compressContactImagefun = async filepath => {
  try {
    const result = await ImageResizer.createResizedImage(
      filepath,
      150,  // maxWidth
      250,  // maxHeight
      'JPEG',
      5,    // quality (0–100) — was 0.05 on the old 0–1 scale
      0,
    );

    const base64Compressed = await RNFS.readFile(result.path, 'base64');
    return {base64: base64Compressed, compressedUri: result.uri};
  } catch (error) {
    return null;
  }
};

export const originalImageCompressFun = async filepath => {
  // const result = await Image.compress(filepath, {
  //   compressionMethod: 'manual',
  //   quality: imagequality.OriginalCompressQuality,
  // });

  const base64Content_original = await RNFS.readFile(filepath, 'base64');
  return {base64_original: base64Content_original, compressedUri: filepath};
};

// export const originalImageCompressFun = async filepath => {
//   const compressedUri = await Image.compress(filepath, {
//     compressionMethod: 'manual',
//     quality: 0.8, // Adjust from 0.1 to 0.8 for best results
//   });

//   const base64Content = await RNFS.readFile(compressedUri, 'base64');
//   return {
//     base64_original: base64Content,
//     compressedUri,
//   };
// };

export const compressVideoFun = async filepath => {
  const result = await Video.compress(filepath, {
    compressionMethod: 'manual',
    bitrate: 64000,
  });

  const base64Compressed = await RNFS.readFile(result, 'base64');
  return {base64: base64Compressed, compressedUri: result};
};

export const originalVideoCompressFun = async filepath => {
  const result = await Video.compress(filepath, {
    compressionMethod: 'auto',
  });

  const base64Content_original = await RNFS.readFile(result, 'base64');
  return {base64_original: base64Content_original, compressedUri: result};
};
