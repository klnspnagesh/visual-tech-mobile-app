import moment from "moment";

/* counts a minute whenever start and end fall in different clock minutes, regardless of seconds
   (mirrors the rule used in LaborTimeSheet.jsx / LaborTypeActivity.jsx) */
const diffMinutesByClockMinute = (startTime, endTime) => {
  const s = moment(startTime);
  const e = moment(endTime);
  if (!s.isValid() || !e.isValid()) return 0;
  let diff = e.clone().startOf("minute").diff(s.clone().startOf("minute"), "minutes");
  if (diff < 0) diff += 24 * 60;
  if (diff < 0) return 0;
  return diff;
};

const sumMinutes = (items) => {
  let total = 0;
  items.forEach((item) => {
    if (!item.start_time || !item.end_time) return;
    total += diffMinutesByClockMinute(item.start_time, item.end_time);
  });
  return total;
};

/* null when empty (mirrors LaborTypeActivity.jsx's calcTotalTime, shown conditionally) */
const formatHoursMinutes = (totalMinutes) => {
  if (!totalMinutes) return null;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

/* "0" when empty (mirrors LaborTimeSheet.jsx's calcWorkflowHours, always shown) */
const formatWorkflowHours = (totalMinutes) => {
  if (!totalMinutes) return "0";
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m === 0 ? `${h}` : `${h}:${String(m).padStart(2, "0")}`;
};

/* WO -> Workflow -> Date -> entries (mirrors LaborTimeSheet.jsx's timeLogSections) */
export const buildWorkOrderSections = (data = []) => {
  const woMap = {};
  const woOrder = [];

  data.forEach((item) => {
    const woKey = item.work_order_id ?? "unknown";
    if (!woMap[woKey]) {
      woMap[woKey] = {
        work_order_id: woKey,
        work_order_interface_number: item.work_order_interface_number,
        work_order_name: item.work_order_name,
        status: item?.status,
        workflow_name: item?.workflow_name || null,
        work_order_workflow_id: item?.work_order_workflow_id,
        wfMap: {},
        wfOrder: [],
      };
      woOrder.push(woKey);
    }
    const wo = woMap[woKey];

    const wfKey = item.work_order_workflow_id ?? item.workflow_name ?? "default";
    if (!wo.wfMap[wfKey]) {
      wo.wfMap[wfKey] = {
        workflow_id: wfKey,
        workflow_name: item?.workflow_name || null,
        status: item?.status,
        work_order_workflow_id: item?.work_order_workflow_id,
        dateMap: {},
        dateOrder: [],
        allItems: [],
      };
      wo.wfOrder.push(wfKey);
    }
    const wf = wo.wfMap[wfKey];
    wf.allItems.push(item);

    const dateKey = item.start_time ? moment(item.start_time).format("M/DD/YY") : "Unknown";
    if (!wf.dateMap[dateKey]) {
      wf.dateMap[dateKey] = [];
      wf.dateOrder.push(dateKey);
    }
    wf.dateMap[dateKey].push(item);
  });

  return woOrder.map((woKey) => {
    const wo = woMap[woKey];
    return {
      work_order_id: wo.work_order_id,
      work_order_interface_number: wo.work_order_interface_number,
      work_order_name: wo.work_order_name,
      status: wo?.status,
      workflow_name: wo?.workflow_name,
      work_order_workflow_id: wo?.work_order_workflow_id,
      workflows: wo.wfOrder.map((wfKey) => {
        const wf = wo.wfMap[wfKey];
        return {
          workflow_id: wf.workflow_id,
          workflow_name: wf.workflow_name,
          totalHrs: formatWorkflowHours(sumMinutes(wf.allItems)),
          status: wf?.status,
          work_order_workflow_id: wf?.work_order_workflow_id,
          dates: wf.dateOrder.map((dateKey) => ({
            date: dateKey,
            items: wf.dateMap[dateKey],
          })),
        };
      }),
    };
  });
};

/* Activity -> WO -> Date -> entries (mirrors LaborTypeActivity.jsx's activitySections) */
export const buildActivitySections = (data = []) => {
  const groupMap = {};
  const groupOrder = [];

  data.forEach((item) => {
    const actKey = /clock/i.test(item?.status || "")
      ? "Clock"
      : (item.workflow_name || item.assignment_status || "Unknown");
    if (!groupMap[actKey]) {
      groupMap[actKey] = { activity: actKey, woMap: {}, woOrder: [] };
      groupOrder.push(actKey);
    }
    const group = groupMap[actKey];

    const woKey = item.work_order_id ?? "unknown";
    if (!group.woMap[woKey]) {
      group.woMap[woKey] = {
        work_order_id: woKey,
        work_order_interface_number: item.work_order_interface_number,
        work_order_name: item.work_order_name,
        status: item?.status,
        workflow_name: item?.workflow_name,
        work_order_workflow_id: item?.work_order_workflow_id,
        dateMap: {},
        dateOrder: [],
        allItems: [],
      };
      group.woOrder.push(woKey);
    }
    const wo = group.woMap[woKey];
    wo.allItems.push(item);
    const dateKey = item.start_time ? moment(item.start_time).format("M/DD/YY") : "Unknown";
    if (!wo.dateMap[dateKey]) { wo.dateMap[dateKey] = []; wo.dateOrder.push(dateKey); }
    wo.dateMap[dateKey].push(item);
  });

  return groupOrder.map((actKey) => {
    const g = groupMap[actKey];
    return {
      activity: g.activity,
      workOrders: g.woOrder.map((woKey) => {
        const wo = g.woMap[woKey];
        return {
          work_order_id: wo.work_order_id,
          work_order_interface_number: wo.work_order_interface_number,
          work_order_name: wo.work_order_name,
          status: wo?.status,
          workflow_name: wo?.workflow_name,
          work_order_workflow_id: wo?.work_order_workflow_id,
          woTotal: formatHoursMinutes(sumMinutes(wo.allItems)),
          dates: wo.dateOrder.map((dk) => ({ date: dk, items: wo.dateMap[dk] })),
        };
      }),
    };
  });
};
