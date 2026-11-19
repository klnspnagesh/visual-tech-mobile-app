import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {Portal} from 'react-native-paper';
import {theme} from '../../theme';
import {ModalEdge} from '../../theme/SurfaceTint';
import Colors from '../../utils/Colors';
import {scale, moderateScale} from '../../utils/Responsive';

const TitleTooltipModal = ({visible, text}) => (
  <Portal>
    {visible && (
      // A Portal is not a <Modal>: ModalEdge outlines the bubble the same way.
      <ModalEdge>
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.scrim} />
          <View style={styles.bubble}>
            <Text style={styles.text}>{text}</Text>
          </View>
        </View>
      </ModalEdge>
    )}
  </Portal>
);

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(theme.spacing.md),
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.modalbgColor,
  },
  bubble: {
    maxWidth: '100%',
    paddingHorizontal: scale(theme.spacing.lg),
    paddingVertical: scale(theme.spacing.md),
    borderRadius: moderateScale(8),
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 4,
  },
  text: {
    color: Colors.black3,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.lg,
    textAlign: 'center',
  },
});

export default TitleTooltipModal;
