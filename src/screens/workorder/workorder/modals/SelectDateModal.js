import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import {SelectDateModalStyles} from './SelectDateModalStyles';
import {IconNames, IconSizes, ModalPositions} from '../../../../utils/Values';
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
import { HandleModeChange } from '../../../../utils/OrientationChange';

const SelectDateModal = ({...props}) => {
  const [isDatePickerVisibleEW, setDatePickerVisibilityEW] =
    React.useState(false);
  const [isDatePickerVisibleLS, setDatePickerVisibilityLS] =
    React.useState(false);

  const handleConfirmLastServd = async date => {
    let FDate = moment(date).format(FilterDate);
    await saveUserInLocalStorageAsync(FDate, 'LSDate');
    setLSDate(FDate);
    hideDatePickerLS();
  };

  const hideDatePickerLS = () => {
    setDatePickerVisibilityLS(false);
  };

  const [LSDate, setLSDate] = React.useState(moment().format(FilterDate));

  const [EWDate, setEWDate] = React.useState(moment().format(FilterDate));
  let orientation = HandleModeChange();

  const showDatePickerEW = () => {
    setDatePickerVisibilityEW(true);
  };
  const handleConfirmEndofWarnty = async date => {
    let FDate = moment(date).format(FilterDate);
    await saveUserInLocalStorageAsync(FDate, 'EWDate');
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
    setLSDate(currentDate);
    setEWDate(currentDate);
    props.filterWorkOrdersByDateRange(currentDate, currentDate);
    await removeUserFromStorageAsync('EWDate');
    await removeUserFromStorageAsync('LSDate');
  };

  const saveDates = async () => {
    props.handleSelectedDates(EWDate, LSDate);
    await saveUserInLocalStorageAsync(EWDate, 'EWDate');
    await saveUserInLocalStorageAsync(LSDate, 'LSDate');
  };

  const formatDate = inputDate => {
    const options = {day: '2-digit', month: 'short', year: 'numeric'};
    const formattedDate = new Date(inputDate).toLocaleDateString(
      'en-US',
      options,
    );
    return formattedDate;
  };

  const today = new Date();
  const maximumDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  React.useEffect(() => {
    (async () => {
      try {
        const EWDateL = await getUserFromStorageAsync('EWDate');
        const LSDateL = await getUserFromStorageAsync('LSDate');
        setEWDate(EWDateL ? EWDateL : EWDate);
        setLSDate(LSDateL ? LSDateL : LSDate);
      } catch (error) {}
    })();
  }, [EWDate, LSDate]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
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
                    <Text style={SelectDateModalStyles.dateModalSelectionText}>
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
                          size={IconSizes.SEMISMALL}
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
                      <Text style={SelectDateModalStyles.startText}>
                        Start :{' '}
                      </Text>
                    </View>
                    <View style={SelectDateModalStyles.startTuchView}>
                      <TouchableOpacity
                        onPress={showDatePickerEW}
                        style={SelectDateModalStyles.startTuch}>
                        <View style={SelectDateModalStyles.startIconView}>
                          <Icon
                            name="calendar"
                            size={15}
                            style={SelectDateModalStyles.startIcon}
                            color={'#000'}
                          />
                          <Text style={SelectDateModalStyles.startDateText}>
                            {EWDate !== '' ? formatDate(EWDate) : 'Select Date'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={SelectDateModalStyles.endMainView}>
                    <View style={SelectDateModalStyles.endView}>
                      <View style={SelectDateModalStyles.endSubView}>
                        <View style={SelectDateModalStyles.endTextView}>
                          <Text style={SelectDateModalStyles.endText}>
                            End :{' '}
                          </Text>
                        </View>

                        <View style={SelectDateModalStyles.endTuchView}>
                          <TouchableOpacity
                            onPress={showDatePickerLS}
                            style={SelectDateModalStyles.endTuch}>
                            <View style={SelectDateModalStyles.endIconView}>
                              <Icon
                                name="calendar"
                                size={15}
                                style={SelectDateModalStyles.endIcon}
                                color={Colors.INBLACK}
                              />
                              <Text style={SelectDateModalStyles.endDateText}>
                                {LSDate !== ''
                                  ? formatDate(LSDate)
                                  : 'Select Date'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>

                      <DateTimePickerModal
                        isVisible={isDatePickerVisibleEW}
                        mode="date"
                        onConfirm={handleConfirmEndofWarnty}
                        onCancel={hideDatePickerEW}
                        maximumDate={maximumDate}
                      />
                    </View>

                    <View>
                      <DateTimePickerModal
                        isVisible={isDatePickerVisibleLS}
                        mode="date"
                        onConfirm={handleConfirmLastServd}
                        onCancel={hideDatePickerLS}
                        maximumDate={maximumDate}
                      />
                    </View>
                  </View>
                </View>

                <View style={SelectDateModalStyles.resetButtonView}>
                  <TouchableOpacity onPress={resetDates}>
                    <View style={SelectDateModalStyles.resetTuchSubView}>
                      <View style={SelectDateModalStyles.resetTuchTextView}>
                        <Text style={SelectDateModalStyles.resetText}>
                          Reset
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={saveDates}>
                    <View style={SelectDateModalStyles.saveSubView}>
                      <Text style={SelectDateModalStyles.saveText}>Save</Text>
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
