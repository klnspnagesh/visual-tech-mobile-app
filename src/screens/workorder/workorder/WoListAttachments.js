import React from 'react';
import {View, TouchableOpacity, Image, StyleSheet} from 'react-native';
import FastImage from 'react-native-fast-image';
import {FlexProps} from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import {PICK_MEDIA} from '../../../utils/constants';
import FileViewer from 'react-native-file-viewer';

const WoListAttachments = ({data}) => {
  const showPdfFun = async data => {
    //Commented Code Required
    // if (data.file_path.includes('.pdf')) {
    //   // SubNavigation({
    //   //   to: PDFVIEW,
    //   //   params: {
    //   //     uri: data?.thumbnail,
    //   //     file_path: data?.file_path,
    //   //     attachment_name: data?.attachment_name,
    //   //   },
    //   //   navigation: navigation,
    //   // });
    // } else {
    FileViewer.open(data.file_path)
      .then(() => {})
      .catch(error => {});
    // }
  };
  return (
    <View>
      <View style={styles.mainView}>
        {data?.file_type?.includes(PICK_MEDIA.APPLICATION) ? (
          <View>
            {data?.file_type?.includes(PICK_MEDIA.PDF) && (
              <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
                <Image
                  source={require('../../../assets/Images/pdfIcon.png')}
                  style={styles.pdfwordIcon}
                />
              </TouchableOpacity>
            )}
            {data?.file_type?.includes(PICK_MEDIA.MSWORD) && (
              <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
                <Image
                  source={require('../../../assets/Images/word.png')}
                  style={styles.pdfwordIcon}
                />
              </TouchableOpacity>
            )}

            {data?.file_type?.includes(PICK_MEDIA.EXCEL) && (
              <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
                <Image
                  source={require('../../../assets/Images/excel.png')}
                  style={styles.excelandText}
                />
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.mainView}>
            {data?.file_type?.includes(PICK_MEDIA.VIDEO) ? (
              <Image
                source={require('../../../assets/Images/videoimage.png')}
                style={styles.pdfwordIcon}
              />
            ) : data?.file_type?.includes(PICK_MEDIA.AUDIO) ? (
              // <TouchableOpacity key={data.ID}>
              <Image
                source={require('../../../assets/Images/audio.png')}
                style={styles.audioImg}
              />
            ) : (
              // </TouchableOpacity>
              <View>
                {data?.file_type?.includes(PICK_MEDIA.TEXT) ? (
                  <TouchableOpacity key={data.ID}>
                    <Image
                      source={require('../../../assets/Images/Notes.png')}
                      style={styles.excelandText}
                    />
                  </TouchableOpacity>
                ) : (
                  <FastImage
                    key={data?.ID}
                    source={
                      {
                        uri: data?.file_path.includes('storage')
                          ? `file://${data?.file_path}`
                          : data?.file_path,
                        priority: FastImage.priority.normal,
                      }
                      // : {
                      //     uri: `data:${data.file_type};base64,${data.thumbnail}`,
                      //     priority: FastImage.priority.normal,
                      //   }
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
    height: 45,
    width: 45,
  },
  excelandText: {
    height: 45,
    width: 45,
    marginTop: 3,
    marginLeft: 3,
    borderRadius: 5,
  },
  audioImg: {height: 38, width: 38},
});
