import React from 'react';
import {View, Text, TouchableOpacity, Image, Alert} from 'react-native';
import {WorkFlowStyles} from './WorkFlowStyles';

const WorkFlowAttachments = ({media, data}) => {
  console.log(data, 'dummy');
  const [imagedata, setimagedata] = React.useState(media);

  React.useEffect(() => {
    if (data && Object.keys(data).length > 0) {
      Alert.alert('testingpassss');
      let x = [...media, data];
      console.log(x.length, '9pack');
      setimagedata(x);
    }
  }, [data, media]);

  return (
    <View style={{flexDirection: 'row'}}>
      {imagedata.map(it => (
        <TouchableOpacity>
          <Image
            key={it.ID}
            source={{uri: it.thumbnail}}
            style={WorkFlowStyles.attachment}
          />
          <Text>{it.file_type}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};
export default WorkFlowAttachments;
