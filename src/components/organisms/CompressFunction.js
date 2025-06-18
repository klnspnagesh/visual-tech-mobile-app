import {Image, Video} from 'react-native-compressor';
import RNFS from 'react-native-fs';
import {imagequality} from '../../utils/constants';

export const compressImagefun = async filepath => {
  const result = await Image.compress(filepath, {
    compressionMethod: 'manual',
    quality: imagequality.CompressQuality,
  });

  const base64Compressed = await RNFS.readFile(result, 'base64');
  return {base64: base64Compressed, compressedUri: result};
};

export const compressContactImagefun = async filepath => {
  try {
    const result = await Image.compress(filepath, {
      maxWidth: 150,  // Reduce width
      maxHeight: 250, // Reduce height
      quality: 0.05,  // Lower quality even further
      compressionMethod: 'auto', // Allow automatic optimization
      format: 'JPEG', // Use JPEG instead of HEIF
    });
    

    const base64Compressed = await RNFS.readFile(result, 'base64');
    return {base64: base64Compressed, compressedUri: result};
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
