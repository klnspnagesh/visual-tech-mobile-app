import React from 'react';
import {View, TouchableOpacity, Image, Text, StyleSheet} from 'react-native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {FlexProps, IconNames, IconSizes} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import {PDFVIEW} from '../../utils/constants';

const WorkFlowAttachments = ({media, data, route, showPdfFun}) => {
  console.log(media, 'testline13');
  const CustNo = route.params.custNo;
  const [imagedata, setimagedata] = React.useState(media);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [imageindex, setImageindex] = React.useState(0);
  const [WoImage, SetWoImage] = React.useState('');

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
    setImageModalVisible(true);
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

  return (
    <View>
      <View style={styles.mainView}>
        {console.log(imagedata, 'imagedata51')}
        {imagedata?.slice(0, 5).map(it =>
          it?.thumbnail?.includes('application/') ? (
            <TouchableOpacity onPress={() => showPdfFun(it)}>
              <View>
                <Image
                  source={
                    it?.thumbnail?.includes('application/pdf')
                      ? require('../../assets/Images/pdfIcon.png')
                      : require('../../assets/Images/word.png')
                  }
                  style={{
                    // marginLeft: 20,
                    height: 50,
                    width: 50,
                  }}
                />
                {/* <Text numberOfLines={2} style={{width: 85, fontWeight: 'bold'}}>
                  {it?.attachment_name}
                </Text> */}
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.mainView}>
              {it?.thumbnail?.includes('video/') ? (
                <TouchableOpacity
                  key={it.ID}
                  onPress={() => NavigateToImage(it)}>
                  <Image
                    source={require('../../assets/Images/videoimage.png')}
                    style={{height: 40, width: 40}}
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
            {chunkArray(imagedata?.slice(5), 5).map((chunk, rowIndex) => (
              <View key={rowIndex} style={Workorderstyles.secondimgExpanded}>
                {chunk.map(it => (
                  <View style={Workorderstyles.specificImg} key={it.ID}>
                    <TouchableOpacity onPress={() => NavigateToImage(it)}>
                      <Image
                        source={{uri: it.thumbnail}}
                        style={WorkFlowStyles.stepattachment}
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
    </View>
  );
};

export default WorkFlowAttachments;
const styles = StyleSheet.create({
  mainView: {flexDirection: FlexProps.DIRECTIONROW},
});
