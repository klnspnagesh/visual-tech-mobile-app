import React from 'react';
import {Image} from 'react-native-compressor';
import RNFS from 'react-native-fs';

export const compressImagefun = async uri => {
  const result = await Image.compress(uri, {
    compressionMethod: 'auto',
  });

  const base64Compressed = await RNFS.readFile(result, 'base64');
  return base64Compressed;
};
