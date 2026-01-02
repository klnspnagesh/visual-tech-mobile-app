import React from 'react';
import { StyleSheet, View } from 'react-native';
import RenderStepNameView from './RenderStepNameView';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import CheckMarakIconComponent from './CheckMarakIconComponent';

const StepNameIconsHeader = ({
  item,
  IconComponent,
  iconSize = 30,
  handleCheckbox,
}) => {
  return (
    <View style={{ flexDirection: 'row',paddingVertical:3}}>
      
      <View style={styles.stepIcon}>
        <IconComponent width={iconSize} height={iconSize} />
      </View>

      <View style={{ flex: 1, justifyContent:"center"}}>
        <RenderStepNameView item={item} />
      </View>

      <View style={styles.stepRightSideIcons}>
        {item?.type !== 'Complete Form' &&
          <>
            <RenderAttachmentIconButton item={item} />
            <RenderNoteIconButton item={item} />
          </>
        }
        <CheckMarakIconComponent
          item={item}
          handleCheckbox={handleCheckbox}
        />
      </View>
    </View>
  );
};

export default React.memo(StepNameIconsHeader);
const styles = StyleSheet.create({
    stepIcon: {
        width: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepRightSideIcons: {
        flexDirection: 'row',
        width: 104,
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginRight:3
    },
})