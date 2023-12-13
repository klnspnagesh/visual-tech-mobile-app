import {StyleSheet, Dimensions} from 'react-native';
import {FontsFamily, FontsValues} from '../../../utils/Values';
import Colors from '../../../utils/Colors';

const {width, height} = Dimensions.get('window');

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
    width: 100,
    height: 150,
    borderRadius: 10,
    position: 'absolute',
    right: 10,
    top: 10,
    zIndex: 1,
  },
  remoteGrid: {
    flex: 1,
    position: 'relative',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  remoteVideo: videoTracks => ({
    width: videoTracks > 2 ? width / videoTracks - 1 : width,
    height: height / videoTracks,
  }),
  optionsContainer: {
    position: 'absolute',
    left: 0,
    bottom: 10,
    right: 0,
    height: 100,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  optionButton: {
    width: 60,
    height: 60,
    marginLeft: 10,
    marginRight: 10,
    borderRadius: 100 / 2,
    backgroundColor: Colors.blue7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionEndButton: {
    width: 60,
    height: 60,
    marginLeft: 10,
    marginRight: 10,
    borderRadius: 100 / 2,
    backgroundColor: Colors.red,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.white,
    letterSpacing: 1.2,
  },
  callIconStyle: {transform: [{rotate: '135deg'}]},
});
