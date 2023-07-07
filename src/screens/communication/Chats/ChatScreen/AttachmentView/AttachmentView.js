import {View, Image} from 'react-native';
import React, {useState, useEffect, useCallback} from 'react';
import {AttachmentViewStyle} from './AttachmentViewStyle';

const PDF_LOGO = require('../../../../../assets/Images/Pdflogo.png');
const VIDEO_LOGO = require('../../../../../assets/Images/Videologo.png');

const AttachmentView = ({item}) => {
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
      {console.log(mediaUrl)}
      {item.media.contentType.startsWith('image/') ? (
        <Image
          source={{uri: mediaUrl}}
          style={AttachmentViewStyle.imageStyle}
        />
      ) : item.media.contentType.startsWith('video/') ? (
        <Image source={VIDEO_LOGO} style={AttachmentViewStyle.imageStyle} />
      ) : (
        <Image source={PDF_LOGO} style={AttachmentViewStyle.imageStyle} />
      )}
    </View>
  );
};

export default AttachmentView;
