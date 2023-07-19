import React from 'react';
import {View, TouchableOpacity, Image, Alert, StyleSheet} from 'react-native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {FlexProps, IconNames, IconSizes} from '../../utils/Values';
import Colors from '../../utils/Colors';

const WorkFlowAttachments = ({media, data}) => {
  const [imagedata, setimagedata] = React.useState(media);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);

  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;
    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }
    return chunkedArr;
  }

  React.useEffect(() => {
    if (data && Object.keys(data).length > 0) {
      Alert.alert(Strings.ADDEDSUCCESS);
      setimagedata(prevImageData => [...prevImageData, data]);
    }
  }, [data, media]);

  return (
    <View>
      <View style={styles.mainView}>
        {imagedata.slice(0, 5).map(it => (
          <View style={styles.mainView}>
            <TouchableOpacity key={it.ID}>
              <Image
                source={{uri: it.thumbnail}}
                style={WorkFlowStyles.attachment}
              />
            </TouchableOpacity>
          </View>
        ))}
        <View>
          {imagedata.length > 5 && !imageViewExpanded && (
            <TouchableOpacity onPress={() => setimageViewExpanded(true)}>
              <Image
                source={require('../../assets/Images/elipsehorizontal.png')}
                style={Workorderstyles.imgthreedots}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View>
        {imageViewExpanded && imagedata.length > 1 && (
          <View style={Workorderstyles.expandimagetagView}>
            {chunkArray(imagedata.slice(5), 5).map((chunk, rowIndex) => (
              <View key={rowIndex} style={Workorderstyles.secondimgExpanded}>
                {chunk.map((it, index) => (
                  <View style={Workorderstyles.specificImg} key={it.ID}>
                    <TouchableOpacity>
                      <Image
                        source={{uri: it.thumbnail}}
                        style={Workorderstyles.imageStyle}
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ))}
            {imageViewExpanded === true && (
              <TouchableOpacity onPress={() => setimageViewExpanded(false)}>
                <Icon
                  name={IconNames.CHEVRONUPOUTLINE}
                  size={IconSizes.MEDIUM}
                  color={Colors.black2}
                  style={Workorderstyles.imgLstIcon}
                />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

export default WorkFlowAttachments;
const styles = StyleSheet.create({
  mainView: {flexDirection: FlexProps.DIRECTIONROW},
});
