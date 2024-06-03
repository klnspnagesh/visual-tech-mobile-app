import {View, Image} from 'react-native';
import React, {useState, useEffect, useCallback} from 'react';
import {AttachmentViewStyle} from './AttachmentViewStyle';
import {useFontSize} from '../../../../../components/FontSizeContext';

const PDF_LOGO = require('../../../../../assets/Images/Pdflogo.png');
const VIDEO_LOGO = require('../../../../../assets/Images/Videologo.png');

const AttachmentView = ({item}) => {
  const {fontSize, iconSize} = useFontSize();
  const [mediaUrl, setMediaUrl] = useState('');

  const getMediaUrl = useCallback(async () => {
    const URL = await item.media.getContentTemporaryUrl();
    setMediaUrl(URL);
  }, [item]);

  useEffect(() => {
    getMediaUrl();
  }, [getMediaUrl]);

  return (
    <View>
      {item.media.contentType.startsWith('image/') ? (
        <Image
          source={{uri: mediaUrl}}
          style={AttachmentViewStyle.imageStyle(iconSize)}
        />
      ) : item.media.contentType.startsWith('video/') ? (
        <Image
          source={VIDEO_LOGO}
          style={AttachmentViewStyle.imageStyle(iconSize)}
        />
      ) : (
        <Image
          source={PDF_LOGO}
          style={AttachmentViewStyle.imageStyle(iconSize)}
        />
      )}
    </View>
  );
};

export default AttachmentView;
