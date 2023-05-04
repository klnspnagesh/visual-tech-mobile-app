import React from 'react';
import {StyleSheet} from 'react-native';

const Loginstyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  textView: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'red',
    letterSpacing: 0.5,
  },
  customTextStyle: {
    color: '#000',
    fontSize: 20,
    fontWeight: '600',
  },
  customTIstyle: {
    width: '90%',
    height: 40,
    alignSelf: 'center',
    backgroundColor: '#fff ',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    borderColor: '#bbb',
    borderWidth: 1,
  },
  inputStyle: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    color: '#000',
  },
  errorStyle: {
    color: 'red',
  },
  customButton: {
    width: '90%',
    alignSelf: 'center',
    backgroundColor: 'lightblue',
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  buttonText: {
    color: '#000',
  },
});
export default Loginstyles;
