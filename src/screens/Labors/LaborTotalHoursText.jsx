import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import { calculateTotalSeconds, formatHMS, hasOpenRecord } from "./laborTotals";

/* Total hours text that ticks every second while the total is running (an open
   record is counted up to "now"). Kept as its own component so only this text
   re-renders each second, not the screen around it. baselineSeconds, when set,
   is shown as-is and nothing ticks. enabled=false stops the timer (e.g. drawer closed). */
export default function LaborTotalHoursText({
  items,
  baselineSeconds = null,
  format = formatHMS,
  enabled = true,
  style,
}) {
  const [, setTick] = useState(0);
  const isRunning = enabled && baselineSeconds == null && hasOpenRecord(items);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const seconds = baselineSeconds ?? calculateTotalSeconds(items);
  return <Text style={style}>{format(seconds)}</Text>;
}
