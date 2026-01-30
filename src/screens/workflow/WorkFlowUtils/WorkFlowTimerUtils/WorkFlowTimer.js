import React, { memo } from "react";
import { View, ActivityIndicator, Pressable } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Colors from "../../../../utils/Colors";

const WorkFlowTimer = ({ woWorkflowId, handleClick, TimerObj }) => {
    console.log(woWorkflowId, 'asjhfljshdglhsdg', TimerObj)

    let iconToShow;

    // Show spinner
    if (TimerObj === "running") {
        iconToShow = <ActivityIndicator size="small" />;
    }

    // Show pause icon
    else if (TimerObj === "pause") {
        iconToShow = (
            <Icon
                name="pause-circle-outline"
                color={Colors.black2}
                size={27}
            />
        );
    }

    // Show play icon (default)
    else {
        iconToShow = (
            <Icon
                name="play-circle-outline"
                color={Colors.black2}
                size={27}
            />
        );
    }

    return (
        <View style={{ justifyContent: "center", alignItems: "center" }}>
            <Pressable onPress={() => handleClick(woWorkflowId)}>
                {iconToShow}
            </Pressable>
        </View>
    );
};

export default memo(WorkFlowTimer);
