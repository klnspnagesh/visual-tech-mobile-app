import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import {SelectDateModalStyles} from './SelectDateModalStyles';
import {
  IconNames,
  IconSizes,
  ModalPositions,
  increaseIconSize,
} from '../../../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Colors from '../../../../utils/Colors';
import {FilterDate} from '../../../../utils/constants';
import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../../../services/LocalStorage';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import Strings from '../../../../utils/Strings';
import {useFontSize} from '../../../../components/FontSizeContext';

const SelectDateModal = ({...props}) => {
  const {fontSize, iconSize} = useFontSize();
  const [isDatePickerVisibleEW, setDatePickerVisibilityEW] =
    React.useState(false);
  const [isDatePickerVisibleLS, setDatePickerVisibilityLS] =
    React.useState(false);

  const handleConfirmLastServd = async date => {
    let FDate = moment(date).format(FilterDate);
    await saveUserInLocalStorageAsync(FDate, Strings.LASTDATE);
    setLSDate(FDate);
    hideDatePickerLS();
  };

  const hideDatePickerLS = () => {
    setDatePickerVisibilityLS(false);
  };

  const [LSDate, setLSDate] = React.useState(moment().format(FilterDate));

  const [EWDate, setEWDate] = React.useState(
    moment().subtract(7, 'days').format(FilterDate),
  );

  let orientation = HandleModeChange();

  const showDatePickerEW = () => {
    setDatePickerVisibilityEW(true);
  };
  const handleConfirmEndofWarnty = async date => {
    let FDate = moment(date).format(FilterDate);
    await saveUserInLocalStorageAsync(FDate, Strings.EWWWDATE);
    setEWDate(FDate);
    hideDatePickerEW();
  };

  const hideDatePickerEW = () => {
    setDatePickerVisibilityEW(false);
  };

  const showDatePickerLS = () => {
    setDatePickerVisibilityLS(true);
  };

  const resetDates = async () => {
    props.props(false);
    const currentDate = moment().format(FilterDate);
    const oneWeekAgo = moment().subtract(7, 'days').format(FilterDate);
    setLSDate(currentDate);
    setEWDate(oneWeekAgo);
    props.filterWorkOrdersByDateRange(oneWeekAgo, currentDate);
    await removeUserFromStorageAsync(Strings.EWWWDATE);
    await removeUserFromStorageAsync(Strings.LASTDATE);
  };

  const saveDates = async () => {
    props.handleSelectedDates(EWDate, LSDate);
    await saveUserInLocalStorageAsync(EWDate, Strings.EWWWDATE);
    await saveUserInLocalStorageAsync(LSDate, Strings.LASTDATE);
  };

  const formatDate = inputDate => {
    const options = {
      day: Strings.TWODIGIT,
      month: Strings.SHORT,
      year: Strings.NUMERIC,
    };
    const formattedDate = new Date(inputDate).toLocaleDateString(
      Strings.EN_US,
      options,
    );
    return formattedDate;
  };

  React.useEffect(() => {
    (async () => {
      try {
        const EWDateL = await getUserFromStorageAsync(Strings.EWWWDATE);
        const LSDateL = await getUserFromStorageAsync(Strings.LASTDATE);
        setEWDate(EWDateL ? EWDateL : EWDate);
        setLSDate(LSDateL ? LSDateL : LSDate);
      } catch (error) {}
    })();
  }, [EWDate, LSDate]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <TouchableOpacity
          style={SelectDateModalStyles.maindateView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={SelectDateModalStyles.dateModalView(orientation)}>
                <View>
                  <View style={SelectDateModalStyles.dateModalSubView}>
                    <Text
                      style={SelectDateModalStyles.dateModalSelectionText(
                        fontSize,
                      )}>
                      Date Selection
                    </Text>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        props.props(false);
                      }}>
                      <View style={SelectDateModalStyles.dateModalCloseIcon}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={increaseIconSize(IconSizes.SEMISMALL, iconSize)}
                          color={Colors.INGRAY}
                          style={SelectDateModalStyles.dateModalCloseIconStyle}
                        />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={SelectDateModalStyles.startView}>
                  <View style={SelectDateModalStyles.startSubView}>
                    <View>
                      <Text style={SelectDateModalStyles.startText(fontSize)}>
                        Start :{' '}
                      </Text>
                    </View>
                    <View style={SelectDateModalStyles.startTuchView}>
                      <TouchableOpacity
                        onPress={showDatePickerEW}
                        style={SelectDateModalStyles.startTuch}>
                        <View style={SelectDateModalStyles.startIconView}>
                          <Icon
                            name={Strings.CALENDERS}
                            size={increaseIconSize(
                              IconSizes.LITTLESMALL,
                              iconSize,
                            )}
                            style={SelectDateModalStyles.startIcon}
                            color={Colors.OOO}
                          />
                          <Text
                            style={SelectDateModalStyles.startDateText(
                              fontSize,
                            )}>
                            {EWDate !== ''
                              ? formatDate(EWDate)
                              : Strings.SELECTDATE}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={SelectDateModalStyles.endMainView}>
                    <View style={SelectDateModalStyles.endView}>
                      <View style={SelectDateModalStyles.endSubView}>
                        <View style={SelectDateModalStyles.endTextView}>
                          <Text style={SelectDateModalStyles.endText(fontSize)}>
                            End :{' '}
                          </Text>
                        </View>

                        <View style={SelectDateModalStyles.endTuchView}>
                          <TouchableOpacity
                            onPress={showDatePickerLS}
                            style={SelectDateModalStyles.endTuch}>
                            <View style={SelectDateModalStyles.endIconView}>
                              <Icon
                                name={Strings.CALENDERS}
                                size={increaseIconSize(
                                  IconSizes.LITTLESMALL,
                                  iconSize,
                                )}
                                style={SelectDateModalStyles.endIcon}
                                color={Colors.INBLACK}
                              />
                              <Text
                                style={SelectDateModalStyles.endDateText(
                                  fontSize,
                                )}>
                                {LSDate !== ''
                                  ? formatDate(LSDate)
                                  : Strings.SELECTDATE}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>

                      <DateTimePickerModal
                        isVisible={isDatePickerVisibleEW}
                        mode={Strings.DATEE}
                        modalPropsIOS={{ supportedOrientations: ['portrait', 'landscape'] }}
                         backdropStyleIOS={{
   width:'auto',
  }}
                                                         pickerStyleIOS={{
                                    alignSelf: 'center',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                   pickerContainerStyleIOS={{
                                    flexDirection:
                                      orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
                                    justifyContent: 'center',
                        
                                  }}
                                  pickerComponentStyleIOS={{
                                    height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
                        
                                  }}
                        onConfirm={handleConfirmEndofWarnty}
                        onCancel={hideDatePickerEW}
                        display="inline"
                      />
                    </View>

                    <View>
                      <DateTimePickerModal
                        isVisible={isDatePickerVisibleLS}
                        mode={Strings.DATEE}
                        modalPropsIOS={{ supportedOrientations: ['portrait', 'landscape'] }}
                         backdropStyleIOS={{
   width:'auto',
  }}
                                                         pickerStyleIOS={{
                                    alignSelf: 'center',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                   pickerContainerStyleIOS={{
                                    flexDirection:
                                      orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
                                    justifyContent: 'center',
                        
                                  }}
                                  pickerComponentStyleIOS={{
                                    height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
                        
                                  }}
                        onConfirm={handleConfirmLastServd}
                        onCancel={hideDatePickerLS}
                        display="inline"
                      />
                    </View>
                  </View>
                </View>

                <View style={SelectDateModalStyles.resetButtonView}>
                  <TouchableOpacity onPress={resetDates}>
                    <View style={SelectDateModalStyles.resetTuchSubView}>
                      <View style={SelectDateModalStyles.resetTuchTextView}>
                        <Text style={SelectDateModalStyles.resetText(fontSize)}>
                          Reset
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={saveDates}>
                    <View style={SelectDateModalStyles.saveSubView}>
                      <Text style={SelectDateModalStyles.saveText(fontSize)}>
                        Save
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default SelectDateModal;
