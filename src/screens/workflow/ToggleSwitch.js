import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  Image,
} from 'react-native';
import PropTypes from 'prop-types';
import {
  FlexProps,
  JustifyContentProps,
  ToggleSwitchPositions,
  alignProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

export default class ToggleSwitch extends React.Component {
  static calculateDimensions(size) {
    switch (size) {
      case 'small':
        return {
          width: 40,
          height: 28,
          padding: 14,
          circleWidth: 30,
          circleHeight: 30,
          translateX: 25,
        };
    }
  }

  static propTypes = {
    isOn: PropTypes.bool.isRequired,
    label: PropTypes.string,
    onColor: PropTypes.string.isRequired,
    offColor: PropTypes.string.isRequired,
    labelStyle: PropTypes.object,
    onToggle: PropTypes.func.isRequired,
    icon: PropTypes.object,
    disabled: PropTypes.bool,
    text: PropTypes.string,
  };

  static defaultProps = {
    isOn: false,
    onColor: Colors.ToggleonColor,
    offColor: Colors.ToggleSwitchbgColor,
    labelStyle: {},
    icon: null,
    disabled: false,
    text: null,
  };

  offsetX = new Animated.Value(0);
  dimensions = ToggleSwitch.calculateDimensions('small');

  createToggleSwitchStyle = () => ({
    justifyContent: JustifyContentProps.CONTENTCENTER,
    width: this.dimensions.width,
    borderRadius: 20,
    padding: this.dimensions.padding,
    backgroundColor: this.props.isOn ? this.props.onColor : this.props.offColor,
  });

  createInsideCircleStyle = () => ({
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    position: 'absolute',
    backgroundColor: this.props.isOn,
    transform: [{translateX: this.props.isOn ? 15 : 0}],
    width: this.dimensions.circleWidth,
    height: this.dimensions.circleHeight,
  });

  handleToggle = () => {
    const {isOn, onToggle} = this.props;
    if (onToggle) {
      onToggle(isOn);
    }
  };

  componentDidMount() {
    this.animateSwitch();
  }

  animateSwitch = () => {
    const toValue = this.props.isOn
      ? this.dimensions.width - this.dimensions.translateX
      : 0;

    Animated.timing(this.offsetX, {
      toValue,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  render() {
    return (
      <View style={styles.container}>
        {this.props.label ? (
          <Text style={[styles.labelStyle, this.props.labelStyle]}>
            {this.props.label}
          </Text>
        ) : null}
        <TouchableOpacity
          disabled={this.props.disabled}
          style={this.createToggleSwitchStyle()}
          activeOpacity={0.8}
          onPress={this.handleToggle}>
          <View style={styles.toggletext}>{this.props.text}</View>

          <Animated.View style={this.createInsideCircleStyle()}>
            {this.props.isOn ? (
              <View style={styles.innercircle}>
                <Image
                  style={styles.ticImage}
                  source={require('../../assets/Images/toggleon.png')}
                />
              </View>
            ) : (
              <View style={styles.innercircle}>
                <View style={styles.closeIcon}>
                  <Icon name={'close'} color={Colors.black} />
                </View>
              </View>
            )}
          </Animated.View>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  labelStyle: {
    marginHorizontal: 10,
  },
  innercircle: {
    position: ToggleSwitchPositions.ABSOLUTE,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
    width: 33,
    height: 33,
    bottom: '0.2%',
    left: '0.2%',
  },
  innercircleoff: {
    marginRight: 30,
    marginTop: 2,
    // position: ToggleSwitchPositions.ABSOLUTE,
    // alignItems: alignProps.ITEMSCENTER,
    // justifyContent: JustifyContentProps.CONTENTCENTER,
    // alignSelf: alignProps.SELFCENTER,
    // width: 33,
    // height: 33,
    // bottom: '0.2%',
    // left: '0.2%',
  },
  toggletext: {
    position: ToggleSwitchPositions.ABSOLUTE,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
    width: 55,
    height: 33,
    bottom: '0.2%',
    left: '0.2%',
  },
  ticImage: {
    height: 32,
    width: 32,
    position: ToggleSwitchPositions.RELATIVE,
    top: 1,
    right: 5,
  },
  closeIcon: {
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    width: 23,
    height: 23,
    marginRight: 5,
    borderWidth: 1,
    borderRadius: 16.5,
    backgroundColor: Colors.white,
    // borderColor: 'black',
    marginTop: 2,
    // marginRight:20
  },
  closeIconImage: {
    width: 20,
    height: 20,
    backgroundColor: Colors.white,
    // marginRight:30
  },
  alignRight: {
    //   position: 'absolute',
    // alignItems: 'center',
    // justifyContent: 'center',
    // right: 0,
  },
  alignLeft: {
    // position: 'absolute',
    // alignItems: 'center',
    // justifyContent: 'center',
    // left: 0,
  },
});
