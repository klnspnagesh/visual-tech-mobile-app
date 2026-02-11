import React, { memo, useRef, useEffect } from "react";
import { View, Pressable, Animated, Easing } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Colors from "../../../../utils/Colors";
 
const WorkFlowTimer = ({ woWorkflowId, handleClick, TimerObj }) => {
 
  const rotateAnim = useRef(new Animated.Value(0)).current;
 
  useEffect(() => {
    if (TimerObj === "running") {
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 3500,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      rotateAnim.stopAnimation();
      rotateAnim.setValue(0);
    }
  }, [TimerObj]);
 
  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
 
  const wrapperStyle = {
    justifyContent: "center",
    alignItems: "center",
    padding: 8,
  };
 
  let iconToShow;
 
  if (TimerObj === "running") {
    iconToShow = (
      <Animated.View style={{ transform: [{ rotate: spin }], ...wrapperStyle }}>
        <Icon name="access-time" size={24} color={Colors.blue7} />
      </Animated.View>
    );
  }
  else if (TimerObj === "pause") {
    iconToShow = (
      <View style={wrapperStyle}>
        <Icon name="pause-circle-outline" size={30} color={Colors.black2} />
      </View>
    );
  }
  else {
    iconToShow = (
      <View style={wrapperStyle}>
        <Icon name="play-circle-outline" size={25} color={Colors.black2} />
      </View>
    );
  }
 
  return (
    <View style={{ justifyContent: "center", alignItems: "center",marginTop:2 }}>
      <Pressable onPress={() => handleClick(woWorkflowId)}>
        {iconToShow}
      </Pressable>
    </View>
  );
};
 
export default memo(WorkFlowTimer);