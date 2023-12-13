import React from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  Text,
} from 'react-native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {FlexProps, IconNames, IconSizes} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import {OriginalandCompressedModal} from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';

const WorkFlowAttachments = ({media, data, route, showPdfFun}) => {
  console.log(media, 'testline13');
  const CustNo = route.params.custNo;
  const [imagedata, setimagedata] = React.useState(media);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [imageindex, setImageindex] = React.useState(0);
  const [WoImage, SetWoImage] = React.useState('');
  const [
    OriginalAndCompressedModalVisible,
    setOriginalAndCompressedModalVisible,
  ] = React.useState(false);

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

  const NavigateToImage = (it, index) => {
    // setImageModalVisible(true);
    setOriginalAndCompressedModalVisible(true);
    setImageindex(index);
    SetWoImage(it);
  };

  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
  };

  React.useEffect(() => {
    if (data && Object.keys(data).length > 0) {
      setimagedata(prevImageData => [...prevImageData, data]);
    }
  }, [data, media]);

  const handleLongPress = imageID => {
    Alert.alert(
      'Delete Image',
      'Are you sure you want to delete ?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          // onPress: () => handleDeleteImage(imageID),
        },
      ],
      {cancelable: true},
    );
  };
  return (
    <View>
      <View style={styles.mainView}>
        {console.log(imagedata, 'imagedata51')}
        {imagedata?.slice(0, 6).map(it =>
          it?.thumbnail?.includes('application/') ? (
            <View>
              {it?.thumbnail?.includes('application/pdf') && (
                <TouchableOpacity key={it.ID} onPress={() => showPdfFun(it)}>
                  <Image
                    source={require('../../assets/Images/pdfIcon.png')}
                    style={styles.pdfwordIcon}
                  />
                </TouchableOpacity>
              )}
              {it?.thumbnail?.includes('application/msword') && (
                <TouchableOpacity key={it.ID} onPress={() => showPdfFun(it)}>
                  <Image
                    source={require('../../assets/Images/word.png')}
                    style={styles.pdfwordIcon}
                  />
                </TouchableOpacity>
              )}

              {it?.thumbnail?.includes('application/vnd.ms-excel') && (
                <TouchableOpacity key={it.ID} onPress={() => showPdfFun(it)}>
                  <Image
                    source={require('../../assets/Images/excel.png')}
                    style={{
                      height: 45,
                      width: 45,
                      marginTop: 3,
                      marginLeft: 3,
                      borderRadius: 5,
                    }}
                  />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.mainView}>
              {it?.thumbnail?.includes('video/') ? (
                <TouchableOpacity
                  key={it.ID}
                  onPress={() => NavigateToImage(it)}>
                  <Image
                    source={require('../../assets/Images/videoimage.png')}
                    style={styles.pdfwordIcon}
                  />
                </TouchableOpacity>
              ) : it?.thumbnail?.includes('audio/') ? (
                <TouchableOpacity
                  key={it.ID}
                  onPress={() => NavigateToImage(it)}>
                  <Image
                    source={require('../../assets/Images/audio.png')}
                    style={{height: 38, width: 38}}
                  />
                </TouchableOpacity>
              ) : (
                <View>
                  {it?.thumbnail?.includes('text/') ? (
                    <TouchableOpacity
                      key={it.ID}
                      onPress={() => showPdfFun(it)}>
                      <Image
                        source={require('../../assets/Images/Notes.png')}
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
                    <TouchableOpacity
                      key={it.ID}
                      onPress={() => NavigateToImage(it)}>
                      <Image
                        source={{uri: it.thumbnail}}
                        style={WorkFlowStyles.stepattachment}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          ),
        )}
        <View>
          {imagedata?.length > 5 && !imageViewExpanded && (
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
        {imageViewExpanded && imagedata?.length > 1 && (
          <View style={Workorderstyles.expandimagetagView}>
            {chunkArray(imagedata?.slice(6), 6).map((chunk, rowIndex) => (
              <View key={rowIndex} style={Workorderstyles.secondimgExpanded}>
                {chunk.map(it =>
                  it?.thumbnail?.includes('application/') ? (
                    <View>
                      {it?.thumbnail?.includes('application/pdf') && (
                        <TouchableOpacity
                          key={it.ID}
                          onPress={() => showPdfFun(it)}>
                          <Image
                            source={require('../../assets/Images/pdfIcon.png')}
                            style={{marginLeft: 3, height: 40, width: 40}}
                          />
                        </TouchableOpacity>
                      )}
                      {it?.thumbnail?.includes('application/msword') && (
                        <TouchableOpacity
                          key={it.ID}
                          onPress={() => showPdfFun(it)}>
                          <Image
                            source={require('../../assets/Images/word.png')}
                            style={styles.pdfwordIcon}
                          />
                        </TouchableOpacity>
                      )}
                      {it?.thumbnail?.includes('application/vnd.ms-excel') && (
                        <TouchableOpacity
                          key={it.ID}
                          onPress={() => showPdfFun(it)}>
                          <Image
                            source={require('../../assets/Images/excel.png')}
                            style={{
                              height: 45,
                              width: 45,
                              marginTop: 3,
                              marginLeft: 3,
                              borderRadius: 5,
                            }}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    <View style={styles.mainView}>
                      {it?.thumbnail?.includes('video/') ? (
                        <TouchableOpacity
                          key={it.ID}
                          onPress={() => NavigateToImage(it)}>
                          <Image
                            source={require('../../assets/Images/videoimage.png')}
                            style={styles.pdfwordIcon}
                          />
                        </TouchableOpacity>
                      ) : (
                        <View>
                          {it?.thumbnail?.includes('text/') ? (
                            <TouchableOpacity
                              key={it.ID}
                              onPress={() => showPdfFun(it)}>
                              <Image
                                source={require('../../assets/Images/Notes.png')}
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
                            <TouchableOpacity
                              key={it.ID}
                              onPress={() => NavigateToImage(it)}>
                              {/* onLongPress={() => handleLongPress(it.ID)}> */}
                              <Image
                                source={{uri: it.thumbnail}}
                                style={WorkFlowStyles.stepattachment}
                              />
                            </TouchableOpacity>
                          )}
                        </View>
                      )}
                    </View>
                  ),
                )}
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

      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        customerNum={CustNo}
        workOrderAttachments={media}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
      />

      <OriginalandCompressedModal
        ImageModal={() => setOriginalAndCompressedModalVisible(false)}
        handleImage={OriginalAndCompressedModalVisible}
        activeObject={WoImage}
        customerNum={CustNo}
        workOrderAttachments={media}
        SetActiveObject={SetWoImage}
        handleImageIndex={handleImageIndex}
      />
    </View>
  );
};

export default WorkFlowAttachments;
const styles = StyleSheet.create({
  mainView: {flexDirection: FlexProps.DIRECTIONROW},
  pdfwordIcon: {
    marginLeft: 3,
    height: 50,
    width: 50,
  },
});
