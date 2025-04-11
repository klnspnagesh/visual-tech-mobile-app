import {Image, Video} from 'react-native-compressor';
import RNFS from 'react-native-fs';
import { imagequality } from '../../utils/constants';

export const compressImagefun = async filepath => {
  const result = await Image.compress(filepath, {
    compressionMethod: 'manual',
    quality: imagequality.CompressQuality,
  });

  const base64Compressed = await RNFS.readFile(result, 'base64');
  return {base64: base64Compressed, compressedUri: result};
};

export const originalImageCompressFun = async filepath => {
  // console.log();
  // const result = await Image.compress(filepath, {
  //   compressionMethod: 'manual',
  //   quality: imagequality.OriginalCompressQuality,
  // });
 
  const base64Content_original = await RNFS.readFile(filepath, 'base64');
  return {base64_original: base64Content_original, compressedUri: filepath};
};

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
