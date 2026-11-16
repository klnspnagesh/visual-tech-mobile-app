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

/* The open record (no end_time yet) at the latest start_time, or null. Several
   records can share that start_time (e.g. a zero-length Clock In logged the same
   second the activity started), so all of them are considered rather than whichever
   comes first in the array. A clock-out at the latest start_time means nothing is
   open — its missing end_time is just how a clock-out is recorded. */
export const findOpenItem = (items) => {
  if (!items?.length) return null;
  const latestStart = items.reduce((max, item) => {
    if (!item.start_time) return max;
    const s = moment(item.start_time);
    if (!s.isValid()) return max;
    return !max || s.isAfter(max) ? s : max;
  }, null);
  const latestItems = latestStart
    ? items.filter((item) => item.start_time && moment(item.start_time).isSame(latestStart))
    : [];
  return latestItems.some((item) => isClockOutStatus(item.status))
    ? null
    : latestItems.find((item) => !item.end_time) ?? null;
};

/* true when calculateTotalSeconds counts up to "now", i.e. the total is still running */
export const hasOpenRecord = (items) => !!findOpenItem(items);

/* Total seconds across activity lines. The open record (see findOpenItem) has its
   end assumed to be "now", so the total reflects elapsed time so far. Intermediate
   records without an end_time are skipped. */
export const calculateTotalSeconds = (items) => {
  if (!items?.length) return 0;
  let totalSeconds = 0;
  const openItem = findOpenItem(items);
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

export const formatHMS = (totalSeconds) => {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};
