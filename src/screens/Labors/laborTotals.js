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

/* Total seconds across activity lines. The open record (no end_time yet) at the
   latest start_time has its end assumed to be "now", so the total reflects elapsed
   time so far. Several records can share that start_time (e.g. a zero-length
   Clock In logged the same second the activity started), so all of them are
   considered rather than whichever comes first in the array. Intermediate records
   without an end_time are skipped. A clock-out at the latest start_time means
   nothing is open — its missing end_time is just how a clock-out is recorded. */
export const calculateTotalSeconds = (items) => {
  if (!items?.length) return 0;
  let totalSeconds = 0;
  const latestStart = items.reduce((max, item) => {
    if (!item.start_time) return max;
    const s = moment(item.start_time);
    if (!s.isValid()) return max;
    return !max || s.isAfter(max) ? s : max;
  }, null);
  const latestItems = latestStart
    ? items.filter((item) => item.start_time && moment(item.start_time).isSame(latestStart))
    : [];
  const openItem = latestItems.some((item) => isClockOutStatus(item.status))
    ? null
    : latestItems.find((item) => !item.end_time) ?? null;
  items.forEach((item) => {
    if (!item.start_time) return;
    if (item.end_time) {
      const diff = diffSecondsExact(item.start_time, item.end_time);
      if (diff > 0) totalSeconds += diff;
    } else if (item === openItem) {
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
