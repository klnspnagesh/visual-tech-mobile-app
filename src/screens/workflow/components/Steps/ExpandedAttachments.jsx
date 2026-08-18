import React, { memo } from "react";
import { View, Image, Pressable } from "react-native";
import Workorderstyles from "../../../workorder/workorder/WorkorderStyles";
import { IconNames, IconSizes, increaseIconSize } from "../../../../utils/Values";
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from "../../../../utils/Colors";
import { workflows_test_ids } from "../../../../utils/AutomationTestId";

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
              <Pressable
                testID={workflows_test_ids.workflow_expanded_attachment_item(it.ID)}
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_expanded_attachment_item(it.ID)}
                onPress={() => NavigateToImage(it)}
                onLongPress={() => HandleAttachmentDeleteModal(it)}>
                <Image
                  source={{ uri: it.thumbnail }}
                  style={Workorderstyles.imageStyle(iconSize)}
                />
              </Pressable>
            </View>
          ))}
        </View>
      ))}

      <Pressable
      testID={workflows_test_ids.workflow_expanded_attachments_collapse}
      accessible={true}
      accessibilityLabel={workflows_test_ids.workflow_expanded_attachments_collapse}
      hitSlop={{ top: 0, bottom: 10, left: 10, right: 10 }}
      onPress={() => setimageViewExpanded(false)}>
        <Icon

          name={IconNames.CHEVRONUPOUTLINE}
          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
          color={Colors.black2}
          style={Workorderstyles.imgLstIcon}
        />
      </Pressable>
    </View>
  );
};

export default memo(ExpandedAttachments);
