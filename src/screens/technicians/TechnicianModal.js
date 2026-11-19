import React from 'react';
import {
  View,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  Linking,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import {theme} from '../../theme';
import {
  ModalPositions,
} from '../../utils/Values';
// import CustomText from '../../components/atoms/CustomText';
import {Varaitions} from '../../utils/constants';
// import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import Colors from '../../utils/Colors';

// import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import PhoneIcon from '../../assets/Images/phone.svg';
import LogOutIcon from '../../assets/Images/logout.svg';
import Avatar from '../../components/atoms/Avatar';
// import { WoDetailsStyles } from '../workorderdetails/WoDetailsStyles';
import DynamicButton from '../../components/DynamicButton';
import ModalHeader from '../../components/molecules/ModalHeader';
import { scale } from '../../utils/Responsive';
import { technicians_test_ids } from '../../utils/AutomationTestId';

const TechnicianModal = ({...props}) => {
  // const {fontSize} = useFontSize();
  const orientation = HandleModeChange();

  const {width, height} = useWindowDimensions();

  const iconSizeValue = 24;

const modalWidth =
  orientation === Varaitions.LANDSCAPE
    ? width * 0.6
    : width * 0.95;

    const getNameInitials = (name) => {
    if (!name) return '';
    const nameArray = name.trim().toUpperCase().split(/\s+/);
    if (nameArray.length > 1) {
      return `${nameArray[0][0]}${nameArray[1][0]}`;
    } else {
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
        testID={technicians_test_ids.technician_modal_backdrop}
        accessible={true}
        accessibilityLabel={technicians_test_ids.technician_modal_backdrop}
        onPress={props.props}
        style={styles.mainView}>

        <TouchableWithoutFeedback>
          <View style={styles.modalView(modalWidth)}>

            {/* Header */}
            <ModalHeader
              title={props.technicianName}
              left={
                <Avatar.Text
                  size={30}
                  label={getNameInitials(
                    props?.technicianName,
                  )}
                  style={styles.avatar}
                  labelStyle={styles.avatarLabel}
                />
              }
              onClose={props.props}
              closeTestID={technicians_test_ids.technician_modal_close}
              inset={10}
              radius={8}
            />
            {/* <View style={styles.headerRow(width)}> */}
            {/*   <Avatar.Text */}
            {/*     size={30} */}
            {/*     label={getNameInitials( */}
            {/*       props?.technicianName, */}
            {/*     )} */}
            {/*     style={styles.avatar} */}
            {/*     labelStyle={styles.avatarLabel} */}
            {/*   /> */}

            {/*   <View style={styles.nameWrapper(width)}> */}
            {/*     <CustomText */}
            {/*       txtStyle={styles.nameText( */}
            {/*         fontSize, */}
            {/*       )} */}
            {/*       text={props.technicianName} */}
            {/*     /> */}
            {/*   </View> */}
            {/*   <Pressable */}
            {/*     testID={technicians_test_ids.technician_modal_close} */}
            {/*     accessible={true} */}
            {/*     accessibilityLabel={technicians_test_ids.technician_modal_close} */}
            {/*     onPress={props.props} */}
            {/*     style={WoDetailsStyles.touchWrapper}> */}
            {/*     <CloseIcon */}
            {/*       width={iconSizeValue} */}
            {/*       height={iconSizeValue} */}
            {/*     /> */}
            {/*   </Pressable> */}
            {/* </View> */}

            
            {/* Buttons */}
            <View style={styles.buttonsRow}>
              <DynamicButton
                  testID={technicians_test_ids.technician_modal_call_button}
                  title={'Call'}
                  Icon={PhoneIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={() => {
                  Linking.openURL(`tel:${props.Phone}`);
                }}
                />
              {props.techItem.length === 1 ? null : (
                <DynamicButton
                  testID={technicians_test_ids.technician_modal_remove_button}
                  title={'Remove From Wo'}
                  Icon={LogOutIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={
                    props.deleteTechFormDetails}
                />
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
  mainView: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalView: modalWidth => ({
    width: modalWidth,
    maxWidth: 500,
    backgroundColor: Colors.white,
    borderRadius: 8,
    padding: 10,
  }),

  headerRow: width => ({
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: width * 0.02,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the modal padding (10) so the red bar runs edge to edge.
    marginTop: -10,
    marginHorizontal: -10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  }),

  avatar: {
    backgroundColor: Colors.tochableColor,
  },

  avatarLabel: {
    color: Colors.black,
  },

  nameWrapper: width => ({
    flex: 1,
    marginLeft: width * 0.01,
  }),

  nameText: fontSize => ({
    fontSize: theme.fontSize.lg,
    // color: Colors.modalHeaderText,
  }),

  buttonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap:scale(10)
  },
});

 