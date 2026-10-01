import moment from "moment";

/* exact elapsed seconds between start and end, no minute rounding */
export const diffSecondsExact = (startTime, endTime) => {
  const s = moment(startTime);
  const e = moment(endTime);
  if (!s.isValid() || !e.isValid()) return 0;
  let diff = e.diff(s, "seconds");
  if (diff < 0) diff += 24 * 60 * 60;
  if (diff < 0) return 0;
  return diff;
};

export const isClockOutStatus = (status) => (status || "").trim().toLowerCase() === "clock out";

export const nowInStoredTimeConvention = () =>
  moment.utc(moment().format("YYYY-MM-DDTHH:mm:ss.SSS"));

/* Total seconds across activity lines. Only the latest record (by start_time),
   if still open (no end_time yet), has its end assumed to be "now", so the total
   reflects elapsed time so far. Intermediate records without an end_time are
   skipped. Clock-out records are excluded since their missing end_time isn't an
   open session — it's just how a clock-out event is recorded. */
export const calculateTotalSeconds = (items) => {
  if (!items?.length) return 0;
  let totalSeconds = 0;
  const lastItem = items.reduce((latest, item) => {
    if (!item.start_time) return latest;
    if (!latest || moment(item.start_time).isAfter(moment(latest.start_time))) return item;
    return latest;
  }, null);
  items.forEach((item) => {
    if (!item.start_time) return;
    if (item.end_time) {
      const diff = diffSecondsExact(item.start_time, item.end_time);
      if (diff > 0) totalSeconds += diff;
    } else if (item === lastItem && !isClockOutStatus(item.status)) {
      const diff = diffSecondsExact(item.start_time, nowInStoredTimeConvention());
      if (diff > 0) totalSeconds += diff;
    }
  });
  return totalSeconds;
};

export const formatHM = (totalSeconds) => {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};
