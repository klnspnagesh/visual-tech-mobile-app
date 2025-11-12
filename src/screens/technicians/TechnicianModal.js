import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Linking,
  StyleSheet,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {CustomerModalStyles} from '../workorder/modals/customermodal/CustomerModalStyles';
import {
  FontsFamily,
  FontsValues,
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
  const navigation = useNavigation();
  let orientation = HandleModeChange();

  const iconSizeValue = increaseIconSize(20, iconSize);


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
      transparent={true}
      onRequestClose={props.props}
      propagateSwipe={true}
      visible={props.props3}>
      <TouchableOpacity
        style={CustomerModalStyles.mainView}
        onPress={props.props}>
        <View style={{width: '100%'}}>
          <TouchableWithoutFeedback style={{width: '100%'}}>
            <View style={CustomerModalStyles.customerviewAlign1(orientation)}>
              <View style={CustomerModalStyles.customerviewAlign2(orientation)}>
                <View
                  style={CustomerModalStyles.viewAligncustomer3(orientation)}>
                  <View style={[CustomerModalStyles.fisrttechnicianView(orientation)]}>
                    <Avatar.Text
                      size={30}
                      label={getNameInitials(props?.technicianName)}
                      style={styles.avatar}
                      labelStyle={styles.labelStyles}
                    />
                    <View style={CustomerModalStyles.techWidth(orientation)}>
                      <CustomText
                        txtStyle={CustomerModalStyles.ImageTechGallerytxt(fontSize)}
                        text={props.technicianName}
                      />
                    </View>
                      <TouchableOpacity
                        onPress={props.props}>
                        <CloseIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </TouchableOpacity>
                  </View>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'center',
                    marginTop: 5,
                  }}>
                  <TouchableOpacity
                    onPress={() => {
                      Linking.openURL(`tel:${props.Phone}`);
                    }}>
                    <View
                      style={{
                        height: 30,
                        paddingHorizontal:
                          props?.techItem?.length === 1
                            ? orientation === Varaitions.LANDSCAPE
                              ? 20
                              : (WINDOWWIDTH * 10) / 100 // Adjust these values as needed
                            : orientation === Varaitions.LANDSCAPE
                            ? 10
                            : 10, // Adjust these values as needed
                        borderWidth: 1,
                        borderRadius: 6,
                        borderColor: Colors.gray4,
                        marginBottom: 8,
                        flexDirection: 'row',
                        marginRight: 10,
                        borderBottomWidth: 3,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <Text
                        style={{
                          textAlign: 'center',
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
                        style={{marginLeft: 5}}
                      />
                    </View>
                  </TouchableOpacity>
                
                  {props.techItem.length === 1 ? (
                    ''
                  ) : (
                    <TouchableOpacity onPress={props.deleteTechFormDetails}>
                      <View
                        style={{
                          height: 30,
                          paddingHorizontal:
                            orientation === Varaitions.LANDSCAPE ? 10 : 8,
                          borderWidth: 1,
                          borderRadius: 6,
                          borderColor: Colors.gray4,
                          marginBottom: 8,
                          borderBottomWidth: 3,
                          flexDirection: 'row',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        <Text
                          style={{
                            textAlign: 'center',
                            fontSize: increaseFontSize(
                              FontsValues.SMALL,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            color:Colors.black
                          }}>
                          Remove From Wo
                        </Text>
                        <LogOutIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                          style={{marginLeft: 8}}
                        />
                      </View>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};
 
export default TechnicianModal;



const styles = StyleSheet.create({
  avatar: {
    backgroundColor: Colors.tochableColor,// customize color
    height: 30, width: 30,
    justifyContent: 'center', alignItems: 'center'
  },
 labelStyles:{color:Colors.black}
});