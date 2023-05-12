import {StyleSheet, View} from 'react-native';
import React from 'react';
import CustomButton from '../../components/atoms/CustomButton';

const FilterImg = '../../assets/Images/FilterIcon.png';
const CalendarImg = '../../assets/Images/CalendarIcon.png';

const Filters = ({
  handleWOnumberfilter,
  handleWODatefilter,
  handleStatusFilter,
}) => {
  return (
    <View style={styles.container}>
      <CustomButton
        btnStyle={styles.filterView}
        text={'WO Number'}
        textStyle={styles.txtStyle}
        onClick={handleWOnumberfilter}
        imageUrl={require(FilterImg)}
        imageStyle={styles.IconStyle}
      />
      <CustomButton
        btnStyle={styles.filterView}
        text={'Date'}
        textStyle={styles.txtStyle}
        onClick={handleWODatefilter}
        imageUrl={require(CalendarImg)}
        imageStyle={styles.IconStyle}
      />
      <CustomButton
        btnStyle={styles.filterView}
        text={'Status'}
        textStyle={styles.txtStyle}
        onClick={handleStatusFilter}
        imageUrl={require(FilterImg)}
        imageStyle={styles.IconStyle}
      />
    </View>
  );
};

export default Filters;

const styles = StyleSheet.create({
  container: {
    width: '90%',
    height: 50,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignSelf: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  txtStyle: {
    color: '#050709',
    fontSize: 12,
    paddingLeft: 3,
    paddingRight: 8,
    fontFamily: 'Sofia Pro Bold',
  },
  IconStyle: {
    width: 16,
    height: 16,
    resizeMode: 'contain',
  },
  filterView: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#DCDCDC',
    borderRadius: 10,
    paddingHorizontal: 10,
  },
});
