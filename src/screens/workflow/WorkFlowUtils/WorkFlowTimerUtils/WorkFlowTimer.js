import React, { memo, useEffect, useRef, useState } from "react";
import {theme} from '../../../../theme';
import { View, Pressable } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import Icon from "react-native-vector-icons/MaterialIcons";
import Colors from "../../../../utils/Colors";
import { scale } from "../../../../utils/Responsive";
import { workflows_test_ids } from "../../../../utils/AutomationTestId";

const SIZE = 22; // 🔥 reduced size
const CENTER = SIZE / 2;
const RADIUS = SIZE / 2 - 1.5;

const WorkFlowTimer = ({ woWorkflowId, handleClick, TimerObj }) => {
  const [time, setTime] = useState(new Date());
  const intervalRef = useRef(null);
  useEffect(() => {
    if (TimerObj === "running") {
      intervalRef.current = setInterval(() => {
        setTime(prev => new Date(prev.getTime() + 1000));
      }, 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [TimerObj]);
  const seconds = time.getSeconds();
  const minutes = time.getMinutes();
  const hours = time.getHours();

  const secondAngle = seconds * 6;
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;

  const wrapperStyle = {
    justifyContent: "center",
    alignItems: "center",
    padding: 4, // reduced padding
  };

  const renderClock = () => (
    <Svg width={SIZE} height={SIZE}>
      <Circle
        cx={CENTER}
        cy={CENTER}
        r={RADIUS}
        stroke={Colors.black3}
        strokeWidth="1.5"
        fill="white"
      />

      {/* Hour markers */}
      {[...Array(12)].map((_, i) => (
        <Line
          key={i}
          x1={CENTER}
          y1={CENTER - RADIUS + 2}
          x2={CENTER}
          y2={CENTER - RADIUS + 5}
   stroke={Colors.black3}
          strokeWidth="1"
          origin={`${CENTER}, ${CENTER}`}
          rotation={i * 30}
        />
      ))}

      {/* Hour hand */}
      <Line
        x1={CENTER}
        y1={CENTER}
        x2={CENTER}
        y2={CENTER - 6}
        stroke="black"
        strokeWidth="2"
        strokeLinecap="round"
        origin={`${CENTER}, ${CENTER}`}
        rotation={hourAngle}
      />

      {/* Second hand */}
      <Line
        x1={CENTER}
        y1={CENTER}
        x2={CENTER}
        y2={CENTER - 9}
        stroke="black"
        strokeWidth="1.5"
        strokeLinecap="round"
        origin={`${CENTER}, ${CENTER}`}
        rotation={secondAngle}
      />
    </Svg>
  );

  return (
    <View style={{ justifyContent: "center", alignItems: "center",paddingHorizontal:scale(2) }}>
      <Pressable testID={workflows_test_ids.workflow_timer_button(woWorkflowId)} accessible={true} accessibilityLabel={workflows_test_ids.workflow_timer_button(woWorkflowId)} onPress={() => handleClick(woWorkflowId)}>
        <View style={wrapperStyle}>
          {TimerObj === "running" ? (
          <Icon name="access-time" size={theme.iconSize.px26} color={Colors.black2} />
          ) : TimerObj === "pause" ? (
            <Icon name="pause-circle-filled" size={theme.iconSize.px26} color={Colors.black2} />
          ) : (
            <Icon name="play-circle-filled" size={theme.iconSize.px26} color={Colors.black2} />
          )}
        </View>
      </Pressable>
    </View>
  );
};
 
export default memo(WorkFlowTimer);