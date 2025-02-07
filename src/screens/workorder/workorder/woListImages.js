import {
  TouchableOpacity,
  Linking,
  View,
  Image,
  TouchableHighlight,
  Text,
  ScrollView,
} from 'react-native';
import React from 'react';
import WoListAttachments from './WoListAttachments';

const WoListImages = ({
  item,
  imageViewExpanded,
  setimageViewExpanded,
  navigation,
}) => {
  React.useEffect(() => {
    if (item?.id) {
      fetchImagesapi(item.id);
    }
  }, [item?.id]);

  const fetchImagesapi = async id => {
    try {
      const Woattachments = await WolistdownloadAttachmentsAsync(id);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  //   if (!imageViewExpanded || item?.attachments?.length <= 6) return null;

  return (
    // <View style={Workorderstyles.expandimagetagView}>
    //   {chunkArray(item?.attachments?.slice(6), 6).map((chunk, rowIndex) => {
    //     const startIndex = 6 + rowIndex * 6;

    //     return (
    //       <View key={rowIndex} style={Workorderstyles.secondimgExpanded}>
    //         {chunk.map((it, index) => (
    //           <View style={Workorderstyles.specificImg} key={it?.ID}>
    //             <TouchableOpacity
    //               onPress={() => NavigateToImage(it, startIndex + index)}>
    //               <WoListAttachments
    //                 key={it}
    //                 data={it}
    //                 navigation={navigation}
    //               />
    //             </TouchableOpacity>
    //           </View>
    //         ))}
    //       </View>
    //     );
    //   })}

    //   {imageViewExpanded && (
    //     <TouchableOpacity
    //       onPress={() => setimageViewExpanded(false)}
    //       style={Workorderstyles.newView}>
    //       <Icon
    //         name={Strings.UPARROW}
    //         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
    //         color={Colors.black2}
    //         style={Workorderstyles.imgLstIcon}
    //       />
    //     </TouchableOpacity>
    //   )}
    // </View>
    <View>
      <Text>hi</Text>
    </View>
  );
};

export default WoListImages;
