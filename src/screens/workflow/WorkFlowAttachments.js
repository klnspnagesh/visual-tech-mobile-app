import React from 'react';
import {View, Text, TouchableOpacity, Image, Alert} from 'react-native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';

const WorkFlowAttachments = ({media, data}) => {
  console.log(data, 'dummy');
  const [imagedata, setimagedata] = React.useState(media);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);

  React.useEffect(() => {
    if (data && Object.keys(data).length > 0) {
      Alert.alert(Strings.ADDEDSUCCESS);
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
          {/* <Text>{it.file_type}</Text> */}
        </TouchableOpacity>
      ))}
      <Text>hiiii</Text>
      {/* {imagedata.length > 3 && !imageViewExpanded && (
        <TouchableOpacity>
          <Image
            source={require('../../assets/Images/elipsehorizontal.png')}
            style={Workorderstyles.imagethreedots}
          />
        </TouchableOpacity>
      )} */}
    </View>
  );
};
export default WorkFlowAttachments;
