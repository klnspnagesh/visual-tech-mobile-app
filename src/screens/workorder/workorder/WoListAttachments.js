import React from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  Text,
} from 'react-native';
import {WorkFlowStyles} from '../../workflow/WorkFlowStyles';
import FastImage from 'react-native-fast-image';

import Icon from 'react-native-vector-icons/Ionicons';
import {FlexProps, IconNames, IconSizes} from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';

const WoListAttachments = ({data}) => {
  console.log(data, 'line18');
  return (
    <View>
      <View style={styles.mainView}>
        {data?.thumbnail?.includes('application/') ? (
          <View>
            {data?.thumbnail?.includes('application/pdf') && (
              // <TouchableOpacity key={data.ID}>
              <Image
                source={require('../../../assets/Images/pdfIcon.png')}
                style={styles.pdfwordIcon}
              />
              // </TouchableOpacity>
            )}
            {data?.thumbnail?.includes('application/msword') && (
              // <TouchableOpacity key={data.ID}>
              <Image
                source={require('../../../assets/Images/word.png')}
                style={styles.pdfwordIcon}
              />
              // </TouchableOpacity>
            )}

            {data?.thumbnail?.includes('application/vnd.ms-excel') && (
              // <TouchableOpacity key={data.ID}>
              <Image
                source={require('../../../assets/Images/excel.png')}
                style={{
                  height: 45,
                  width: 45,
                  marginTop: 3,
                  marginLeft: 3,
                  borderRadius: 5,
                }}
              />
              // </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.mainView}>
            {data?.thumbnail?.includes('video/') ? (
              <Image
                source={require('../../../assets/Images/videoimage.png')}
                style={styles.pdfwordIcon}
              />
            ) : data?.thumbnail?.includes('audio/') ? (
              // <TouchableOpacity key={data.ID}>
              <Image
                source={require('../../../assets/Images/audio.png')}
                style={{height: 38, width: 38}}
              />
            ) : (
              // </TouchableOpacity>
              <View>
                {data?.thumbnail?.includes('text/') ? (
                  <TouchableOpacity key={data.ID}>
                    <Image
                      source={require('../../../assets/Images/Notes.png')}
                      style={{
                        height: 45,
                        width: 45,
                        marginTop: 3,
                        marginLeft: 3,
                        borderRadius: 5,
                      }}
                    />
                  </TouchableOpacity>
                ) : (
                  <FastImage
                    key={data?.ID}
                    source={
                      data?.thumbnail.includes('base64')
                        ? {uri: data?.thumbnail}
                        : {
                            uri: `data:${data.file_type};base64,${data.thumbnail}`,
                            priority: FastImage.priority.normal,
                          }
                    }
                    style={Workorderstyles.imageStyle}
                  />
                )}
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

export default WoListAttachments;
const styles = StyleSheet.create({
  mainView: {flexDirection: FlexProps.DIRECTIONROW},
  pdfwordIcon: {
    marginLeft: 3,
    height: 50,
    width: 50,
  },
});
