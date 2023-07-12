import {StyleSheet} from 'react-native';
import {FontsFamily, FontsValues} from '../../../utils/Values';

export const VideoroomStyle = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    position: 'relative',
  },
  callContainer: {
    flex: 1,
    position: 'relative',
    overflow: 'visible',
  },
  welcome: {
    fontSize: 30,
    textAlign: 'center',
    paddingTop: 40,
  },
  input: {
    height: 50,
    borderWidth: 1,
    marginRight: 70,
    marginLeft: 70,
    marginTop: 50,
    textAlign: 'center',
    backgroundColor: 'white',
  },
  button: {
    marginTop: 100,
  },
  localVideo: {
    // flex: 1,
    width: 150,
    height: 250,
    position: 'absolute',
    right: 10,
    bottom: 10,

    zIndex: 1,
    // transform: [{scale: 1.1}],
  },
  remoteGrid: {
    flex: 1,
    position: 'relative',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  remoteVideo: {
    // flex: 1,
    // flexGrow: 1,
    width: 150,
    height: 150,
    // position: 'relative',
    // overflow: 'visible',
    // zIndex: 0,
  },
  optionsContainer: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    right: 0,
    height: 100,
    backgroundColor: 'blue',
    flexDirection: 'row',
    alignItems: 'center',
    // overflow
  },
  optionButton: {
    width: 60,
    height: 60,
    marginLeft: 10,
    marginRight: 10,
    borderRadius: 100 / 2,
    backgroundColor: 'grey',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
});
