import React, { memo } from "react";
import { View, TouchableOpacity, Image } from "react-native";
import Workorderstyles from "../../../workorder/workorder/WorkorderStyles";
import { IconNames, IconSizes, increaseIconSize } from "../../../../utils/Values";
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from "../../../../utils/Colors";

const ExpandedAttachments = ({
  attachments,
  iconSize,
  NavigateToImage,
  HandleAttachmentDeleteModal,
  setimageViewExpanded,
}) => {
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
  return (
    <View style={Workorderstyles.mainexpandimagetagView}>
      {chunkArray(attachments.slice(5), 5).map((chunk, rowIndex) => (
        <View key={rowIndex} style={Workorderstyles.secondimgExpanded}>
          {chunk.map(it => (
            <View style={Workorderstyles.specificImg} key={it.ID}>
              <TouchableOpacity
                onPress={() => NavigateToImage(it)}
                onLongPress={() => HandleAttachmentDeleteModal(it)}>
                <Image
                  source={{ uri: it.thumbnail }}
                  style={Workorderstyles.imageStyle(iconSize)}
                />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ))}

      <TouchableOpacity onPress={() => setimageViewExpanded(false)}>
        <Icon

          name={IconNames.CHEVRONUPOUTLINE}
          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
          color={Colors.black2}
          style={Workorderstyles.imgLstIcon}
        />
      </TouchableOpacity>
    </View>
  );
};

export default memo(ExpandedAttachments);
