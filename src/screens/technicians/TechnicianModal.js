import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  Linking,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import CustomText from '../../components/atoms/CustomText';
import {
  Varaitions,
  WINDOWWIDTH,
} from '../../utils/constants';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import Colors from '../../utils/Colors';

import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import PhoneIcon from '../../assets/Images/phone.svg';
import LogOutIcon from '../../assets/Images/logout.svg';
import { Avatar } from 'react-native-paper';

const TechnicianModal = ({...props}) => {
  const {fontSize, iconSize} = useFontSize();
  const orientation = HandleModeChange();

  const {width, height} = useWindowDimensions();

  const iconSizeValue = increaseIconSize(20, iconSize);

const modalWidth =
  orientation === Varaitions.LANDSCAPE
    ? width * 0.6
    : width * 0.95;

    const getNameInitials = (name) => {
    if (!name) return '';
    const nameArray = name.trim().toUpperCase().split(/\s+/);
    if (nameArray.length > 1) {
      // Take first letter of first two words
      return `${nameArray[0][0]}${nameArray[1][0]}`;
    } else {
      // Take first two letters of single word
      return nameArray[0].substring(0, 2);
    }
  };
 
  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent
      visible={props.props3}
      onRequestClose={props.props}>

      {/* overlay */}
      <Pressable
        onPress={props.props}
        style={styles.mainView}>

        <TouchableWithoutFeedback>
          <View style={styles.modalView(modalWidth)}>
            {/* header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: width * 0.02,
              }}>

              <Avatar.Text
                size={30}
                label={getNameInitials(
                  props?.technicianName,
                )}
                style={{
                  backgroundColor:
                    Colors.tochableColor,
                }}
                labelStyle={{
                  color: Colors.black,
                }}
              />

              <View
                style={{
                  flex: 1,
                  marginLeft: width * 0.01,
                }}>
                <CustomText
                  txtStyle={{
                    fontSize: increaseFontSize(
                      FontsValues.MEDIUM,
                      fontSize,
                    ),
                  }}
                  text={props.technicianName}
                />
              </View>
              <Pressable onPress={props.props}>
                <CloseIcon
                  width={iconSizeValue}
                  height={iconSizeValue}
                />
              </Pressable>
            </View>
            {/* buttons */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
              }}>
              <Pressable
                onPress={() => {
                  Linking.openURL(`tel:${props.Phone}`);
                }}>
                <View
                  style={{
                    height: 34,
                    paddingHorizontal:
                      props?.techItem?.length === 1
                        ? modalWidth * 0.1
                        : 12,
                    borderWidth: 1,
                    borderRadius: 6,
                    borderColor: Colors.gray4,
                    borderBottomWidth: 3,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    // marginRight: 10,
                  }}>
                  <Text
                    style={{
                      fontSize: increaseFontSize(
                        FontsValues.SMALL,
                        fontSize,
                      ),
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      color: Colors.black
                    }}>
                    Call
                  </Text>
                  <PhoneIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                    style={{ marginLeft: 5 }}
                  />
                </View>
              </Pressable>
               {props.techItem.length === 1 ? null : ( 
              <Pressable
                onPress={
                  props.deleteTechFormDetails}>
                <View
                  style={styles.removeWo}>
                  <Text
                    style={{
                      fontSize: increaseFontSize(
                        FontsValues.SMALL,
                        fontSize,
                      ),
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      color: Colors.black
                    }}>
                    Remove From Wo
                  </Text>
                  <LogOutIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                    style={{ marginLeft: 8 }}
                  />
                </View>
              </Pressable>
             )}
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Pressable>
    </Modal>
  );
};
export default TechnicianModal;
const styles = StyleSheet.create({
  removeWo: {
    height: 34,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft:10
  },
  mainView: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: (modalWidth) => ({
    width: modalWidth,
    maxWidth: 500,
    backgroundColor: Colors.white,
    borderRadius: 8,
    padding: 10,
  })
});

 