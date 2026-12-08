import db from '../SqliteMainDb';
import {getWoAdditionalFieldsAync} from '../../services/CreateWoService';
import {
  selectAllEquipmentTypes,
  selectAllManufactureTypes,
} from '../../screens/equipment/components/EquipDropDownAPI';
import Strings from '../../utils/Strings';
import {getDateRelativeToToday} from '../../services/AuthService';
import {notesTagsTypes, ViewType} from '../../utils/constants';
import {generateUuiduuidv4} from '../../services/Uuid';
import {MathTruncHandler, MathTruncStringHandler} from '../../components/MathTruncHandler';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { findByRecordeRcentViewExists } from './MemoryBoardRepository';
import { useLoginDetailsStore } from '../../store/globalStore';
import { isVideo } from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { getAttachmentSasUrlByPathUrl } from '../../services/AttachmentServices';
import { getAttachmentByWoId } from './DbAttachments';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import { getSelectedNoteTypeFromDb } from '../../services/NotesService';
import {workflowDb} from '../../screens/workflow/WorkflowParent';

async function fetchWorkOrders(workorder) {
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  try {
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT * FROM work_order WHERE work_order_id=? AND sponsor_id=?',
            [MathTruncHandler(workorder), MathTruncHandler(loggedInSponsor)],
            async (_, res) => {
              const woDetails = [];
              for (let i = 0; i < res.rows.length; i++) {
                woDetails.push(res.rows.item(i));
              }
              resolve(woDetails);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  } catch (error) {
    throw error;
  }
}

async function fetchCustomerDetails(customerId) {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT * FROM customer WHERE customer_id=? AND sponsor_id=?',
            [customerId, loggedInSponsor],
            async (_, res) => {
              const customers = [];
              for (let i = 0; i < res.rows.length; i++) {
                customers.push(res.rows.item(i));
              }              
              resolve(customers[0]);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  } catch (error) {
    throw error;
  }
}

function fetchDetailsPageNotes(workorder) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM note WHERE  reference_id=? AND reference_type=?',
          [MathTruncStringHandler(workorder), notesTagsTypes.work_order],
          (_, res) => {
            const detailsPageNotes = [];
            for (let i = 0; i < res.rows.length; i++) {
              detailsPageNotes.push(res.rows.item(i));
            }

            resolve(detailsPageNotes);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
}

// 'SELECT * FROM tag WHERE reference_type = 100 AND reference_id=? AND sponsor_id=?',
async function fetchTagDetails(workorderId) {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT * FROM tag WHERE reference_id=? AND sponsor_id=?',
            [MathTruncHandler(workorderId), loggedInSponsor],
            async (_, res) => {
              const tags = [];
              for (let i = 0; i < res.rows.length; i++) {
                tags.push(res.rows.item(i));
              }
              resolve(tags);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  } catch (error) {
    throw error;
  }
}

export const fetchTechnicians = async (_techId, workorder) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT * FROM assignment WHERE work_order_id=? AND sponsor_id=?',
            [MathTruncStringHandler(workorder), MathTruncStringHandler(loggedInSponsor)],
            async (_, res) => {
              const techs = [];
              for (let i = 0; i < res.rows.length; i++) {
                techs.push(res.rows.item(i));
              }
              resolve(techs);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  } catch (error) {
    throw error;
  }
}

export async function fetchTaskTechnicians(taskId, workorder) {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT * FROM assignment WHERE work_order_id=? AND sponsor_id=? AND interface_number=? AND reference_type=?',
            [MathTruncHandler(workorder), loggedInSponsor, taskId, notesTagsTypes.unapplied_time],
            async (_, res) => {
              const techs = [];
              for (let i = 0; i < res.rows.length; i++) {
                techs.push(res.rows.item(i));
              }
              resolve(techs);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  } catch (error) {
    throw error;
  }
}


// export function fetchEquipmentDetails(workorderId) {
//   return new Promise((resolve, reject) => {
//     db.transaction(
//       tx => {
//         tx.executeSql(
//           'SELECT * FROM work_order_equipment woEquip inner join equipment equip on woEquip.equipment_id =equip.equipment_id Where woEquip.work_order_id=?',
//           [workorderId],
//           async (_, res) => {
//             const equipments = [];
//             for (let i = 0; i < res.rows.length; i++) {
//               equipments.push(res.rows.item(i));
//             }

//             resolve(equipments);
//           },
//           (_, error) => {
//             reject(error);
//           },
//         );
//       },
//       error => {
//         reject(error);
//       },
//       () => {
//         // Transaction completed successfully if needed
//       },
//     );
//   });
// }

export async function fetchEquipmentCount(workorderId) {
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return new Promise((resolve, reject) => {
    workflowDb(db).transaction(
      tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS cnt FROM work_order_equipment WHERE work_order_id=? AND sponsor_id=?',
          [MathTruncHandler(workorderId), loggedInSponsor],
          (_, res) => {
            resolve(res.rows.item(0)?.cnt ?? 0);
          },
          (_, error) => reject(error),
        );
      },
      error => reject(error),
    );
  });
}

export async function fetchEquipmentDetails(workorderId) {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      workflowDb(db).transaction(
        tx => {
          tx.executeSql(
            `SELECT * FROM work_order_equipment woEquip
            INNER JOIN equipment equip ON woEquip.equipment_id = equip.equipment_id
            WHERE woEquip.work_order_id=? AND woEquip.sponsor_id=? `,
            [MathTruncHandler(workorderId), loggedInSponsor],
            async (_, res) => {
              const equipments = [];
              for (let i = 0; i < res.rows.length; i++) {
                equipments.push(res.rows.item(i));
              }
              resolve(equipments);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  } catch (error) {
    throw error;
  }
}



export async function fetchWorkOrderWorkflowDetails(workorderId) {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      workflowDb(db).transaction(
        tx => {
          tx.executeSql(
            // LEFT JOIN: a workflow on the work order counts even when its
            // template is not in the local workflow list - an AI-generated
            // workflow's template is inactive and never is - as the Workflows
            // tab shows it either way.
            `SELECT wo_wf.*, wf.*
             FROM work_order_workflow wo_wf
             LEFT JOIN work_Flows wf ON wo_wf.workflow_id = wf.workflow_id
             WHERE wo_wf.work_order_id = ? AND wo_wf.sponsor_id = ?`,
            [MathTruncStringHandler(workorderId), loggedInSponsor],
            async (_, res) => {
              const woWorkflowResponse = [];
              for (let i = 0; i < res.rows.length; i++) {
                woWorkflowResponse.push(res.rows.item(i));
              }
              resolve(woWorkflowResponse.length || 0);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
      );
    });
  } catch (error) {
    throw error;
  }
}

export const equipmentDataDuplicateDetails = async equipId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM equipment WHERE equipment_id = ?`,
        [equipId],
        async (_tx, {rows}) => {
          if (rows.raw().length > 0) {
            const uuidNo = await generateUuiduuidv4();
            const data = rows.raw();

            const EquipmentDetails = {
              equipment_id: uuidNo || null,
              transaction_id: data[0]?.transaction_id || null,
              uuid_id: uuidNo,
              customer_id: data[0]?.customer_id || null,
              equipment_type: data[0]?.equipment_type || null,
              location: data[0]?.location || null,
              manufacturer_code: data[0]?.manufacturer_code || null,
              model_number: data[0]?.model_number || null,
              sequence_id: data[0]?.sequence_id || null,
              serial_number: data[0]?.serial_number || null,
              created_by: data[0]?.created_by || null,
              modified_by: data[0]?.modified_by || null,
              created_date: data[0]?.created_date || null,
              modified_date: data[0]?.modified_date || null,
              extra_field_1: data[0]?.extra_field_1 || null,
              extra_field_2: data[0]?.extra_field_2 || null,
              extra_field_3: data[0]?.extra_field_3 || null,
              extra_field_4: data[0]?.extra_field_4 || null,
              extra_field_5: data[0]?.extra_field_5 || null,
              extra_field_6: data[0]?.extra_field_6 || null,
              extra_field_7: data[0]?.extra_field_7 || null,
              extra_field_8: data[0]?.extra_field_8 || null,
              extra_field_9: data[0]?.extra_field_9 || null,
              extra_field_10: data[0]?.extra_field_10 || null,
              extra_field_11: data[0]?.extra_field_11 || null,
              extra_field_12: data[0]?.extra_field_12 || null,
              extra_field_13: data[0]?.extra_field_13 || null,
              extra_field_14: data[0]?.extra_field_14 || null,
              extra_field_15: data[0]?.extra_field_15 || null,
              extra_field_16: data[0]?.extra_field_16 || null,
              extra_field_17: data[0]?.extra_field_17 || null,
              extra_field_18: data[0]?.extra_field_18 || null,
              extra_field_19: data[0]?.extra_field_19 || null,
              extra_field_20: data[0]?.extra_field_20 || null,
              extra_field_21: data[0]?.extra_field_21 || null,
              extra_field_22: data[0]?.extra_field_22 || null,
              extra_field_23: data[0]?.extra_field_23 || null,
              extra_field_24: data[0]?.extra_field_24 || null,
              extra_field_25: data[0]?.extra_field_25 || null,
              extra_field_26: data[0]?.extra_field_26 || null,
              extra_field_27: data[0]?.extra_field_27 || null,
              extra_field_28: data[0]?.extra_field_28 || null,
              extra_field_29: data[0]?.extra_field_29 || null,
              extra_field_30: data[0]?.extra_field_30 || null,
              note: data[0]?.note || null,
              interface_number: data[0]?.interface_number || null,
              interface_sub_number: data[0]?.interface_sub_number || null,
              sponsor_id: data[0]?.sponsor_id || null,
              install_date: data[0]?.install_date || null,
              warranty_date: data[0]?.warranty_date || null,
              active: data[0]?.active || null,
              unit_reference: data[0]?.unit_reference || null,
            };

            resolve(EquipmentDetails);
          } else {
            resolve(null); // No data found, return null
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const getwoAttachmentDetails = async work_order_id => {

  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];
        tx.executeSql(
           getAttachmentByWoId,
          // getAttachmentByWoId now has 6 placeholders — see its definition.
          [
            notesTagsTypes.work_order, MathTruncStringHandler(work_order_id),
            MathTruncStringHandler(work_order_id), notesTagsTypes.work_order,
            MathTruncStringHandler(work_order_id), notesTagsTypes.work_order,
          ],
          async (innertx, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                if (results.rows.item(i).path_url !== null) {
                  const item = results.rows.item(i);
                  const { file_type, path_url, id } = item;

                  // Filter out signature attachments
                  if (file_type?.toLowerCase?.() === 'signature') {
                    continue;
                  }

                  const isLocalPath = path_url && !path_url.startsWith('http');

                  // const isVideoFile = isVideo(file_type);
                  // let sasUrl = null;
                  // if (isVideoFile) {
                  //   sasUrl = await getAttachmentSasUrlByPathUrl(path_url, id);
                  //   if (!sasUrl) continue;
                  // }

                  attachmentArray.push({
                    attachment_name: item?.file_name,
                    attachment_type: item?.file_type,
                    company_id: item?.sponsor_id,
                    customer_id: item?.customer_id,
                    equipment_id: item?.equipment_id,
                    file_type: item?.file_type,
                    id: item?.id,
                    reference_type: item?.reference_type,
                    reference_id: item?.reference_id,
                    technician_id: item?.technician_id,
                    file_path: item?.path_url,
                    original_file_path: item?.original_path_url,
                    workorder_id: item?.work_order_id,
                    workorder_step_id: item?.workorder_step_id,
                    workorder_workflow_id: item?.workorder_workflow_id,
                    created_date: item?.created_date,
                    ...(isLocalPath && { local_file_path: `${path_url}?v=${Date.now()}` }),
                  });
                }
              }
            }
            resolve(attachmentArray);
          },
          error => {
            reject(error);
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};

// function formatDate(date) {
//   const month = String(date.getUTCMonth() + 1).padStart(2, '0');
//   const day = String(date.getUTCDate()).padStart(2, '0');
//   const year = date.getUTCFullYear();
//   return `${year}-${month}-${day}`;
// }

const shiftDateString = (dateStr, days) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const shifted = new Date(year, month - 1, day + days);
  const pad = n => n.toString().padStart(2, '0');
  return `${shifted.getFullYear()}-${pad(shifted.getMonth() + 1)}-${pad(shifted.getDate())}`;
};

export async function fetchWoListBasedOnTech() {
  try {
    const viewLimit = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT];
    const Tech_Id =  useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    const TechncianDate = getDateRelativeToToday(viewLimit);
    const presentDateRange = getDateRange(TechncianDate);
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]

    // Always look one extra day back so work still open from yesterday isn't dropped
    const windowStartDate = shiftDateString(presentDateRange.startDate, -1);

    const sql = `
WITH assi_filt AS (
  SELECT *
  FROM assignment
  WHERE technician_code = ?
    AND sponsor_id = ?
    AND scheduled BETWEEN ? AND ?
),

ranked AS (
  SELECT
    a.*,
    ROW_NUMBER() OVER (
      PARTITION BY a.assignment_id
      ORDER BY a.scheduled DESC, a.scheduled_time DESC
    ) AS rn
  FROM assi_filt a
),

ref120 AS (
  SELECT
    a.*,
    1 AS rn
  FROM assignment a
  WHERE a.reference_type = 120
    AND CAST(a.work_order_id AS INTEGER) = 0
    AND a.technician_code = ?
    AND a.sponsor_id = ?
    AND date(a.scheduled) BETWEEN date(?) AND date(?)
)

SELECT
  wo.*,
  r.assignment_id,
  r.status AS assignmentStatus,
  r.scheduled,
  r.scheduled_time,
  r.technician_code,
  r.reference_type,
  r.interface_number              -- ✅ instead of NULL
FROM ranked r
JOIN work_order wo
  ON wo.work_order_id = r.work_order_id
WHERE r.rn = 1

UNION ALL

SELECT
  wo.*,
  r.assignment_id,
  r.status AS assignmentStatus,
  r.scheduled,
  r.scheduled_time,
  r.technician_code,
  r.reference_type,
  r.interface_number
FROM ref120 r
LEFT JOIN work_order wo
  ON wo.work_order_id = r.work_order_id

ORDER BY scheduled, scheduled_time;
`;

    const params = [
      // existing
      Tech_Id,
      loggedInSponsor,
      windowStartDate,
      presentDateRange.endDate,

      // for reference_type = 120
      Tech_Id,
      loggedInSponsor,
      windowStartDate,
      presentDateRange.endDate,
    ];
    const results = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          sql,
          params,
          (techtx, woresults) => {
            const wolist = [];
            for (let i = 0; i < woresults.rows.length; i++) {
              wolist.push(woresults.rows.item(i));
            }
            resolve(wolist);
          },
          error => reject(error),
        );
      });
    });

    return results;
  } catch (error) {
    throw error;
  }
}


export async function fetchOpenWoListBasedOnTech() {
  try {
    const viewLimit = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT]
    const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID]
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    const technicianDate = getDateRelativeToToday(viewLimit);
    const presentDateRange = getDateRange(technicianDate);

    // Always look one extra day back so work still open from yesterday isn't dropped
    const windowStartDate = shiftDateString(presentDateRange.startDate, -1);

    const sql = `
WITH assi_filt AS (
  SELECT *
  FROM assignment
  WHERE technician_code = ?
    AND sponsor_id = ?
    AND scheduled BETWEEN ? AND ?
    AND (status IS NULL OR UPPER(status) NOT IN ('SUSPENDED', 'DEPARTED', 'DONE'))
),

ranked AS (
  SELECT
    a.*,
    ROW_NUMBER() OVER (
      PARTITION BY a.assignment_id
      ORDER BY a.scheduled DESC, a.scheduled_time DESC
    ) AS rn
  FROM assi_filt a
),

ref120 AS (
  SELECT
    a.*,
    1 AS rn
  FROM assignment a
  WHERE a.reference_type = 120
    AND CAST(a.work_order_id AS INTEGER) = 0
    AND a.technician_code = ?
    AND a.sponsor_id = ?
    AND date(a.scheduled) BETWEEN date(?) AND date(?)
    AND (a.status IS NULL OR UPPER(a.status) NOT IN ('SUSPENDED', 'DEPARTED', 'DONE'))
)

SELECT
  wo.*,
  r.assignment_id,
  r.status AS assignmentStatus,
  r.scheduled,
  r.scheduled_time,
  r.technician_code,
  r.reference_type,
  r.interface_number              -- ✅ instead of NULL
FROM ranked r
JOIN work_order wo
  ON wo.work_order_id = r.work_order_id
WHERE r.rn = 1

UNION ALL

SELECT
  wo.*,
  r.assignment_id,
  r.status AS assignmentStatus,
  r.scheduled,
  r.scheduled_time,
  r.technician_code,
  r.reference_type,
  r.interface_number
FROM ref120 r
LEFT JOIN work_order wo
  ON wo.work_order_id = r.work_order_id

ORDER BY scheduled, scheduled_time;
`;

    const params = [
      // main filter
      Tech_Id,
      loggedInSponsor,
      windowStartDate,
      presentDateRange.endDate,

      // reference_type = 120 filter
      Tech_Id,
      loggedInSponsor,
      windowStartDate,
      presentDateRange.endDate,
    ];

    const results = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          sql,
          params,
          (_, woresults) => {
            const list = [];
            for (let i = 0; i < woresults.rows.length; i++) {
              list.push(woresults.rows.item(i));
            }
            resolve(list);
          },
          error => reject(error),
        );
      });
    });

    return results;
  } catch (error) {
    throw error;
  }
}

export async function hasAnyAssignmentsForTech() {
  try {
    const viewLimit = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT];
    const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    const technicianDate = getDateRelativeToToday(viewLimit);
    const presentDateRange = getDateRange(technicianDate);
    const windowStartDate = shiftDateString(presentDateRange.startDate, -1);

    const sql = `
      SELECT COUNT(*) AS cnt FROM (
        SELECT assignment_id FROM assignment
        WHERE technician_code = ?
          AND sponsor_id = ?
          AND scheduled BETWEEN ? AND ?

        UNION ALL

        SELECT assignment_id FROM assignment
        WHERE reference_type = 120
          AND CAST(work_order_id AS INTEGER) = 0
          AND technician_code = ?
          AND sponsor_id = ?
          AND date(scheduled) BETWEEN date(?) AND date(?)
      )
    `;

    const params = [
      Tech_Id, loggedInSponsor, windowStartDate, presentDateRange.endDate,
      Tech_Id, loggedInSponsor, windowStartDate, presentDateRange.endDate,
    ];

    const count = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          sql,
          params,
          (_, results) => resolve(results.rows.item(0)?.cnt || 0),
          error => reject(error),
        );
      });
    });

    return count || 0;
  } catch (error) {
    console.error('Error in hasAnyAssignmentsForTech:', error);
    return 0;
  }
}


const formatDate = date => {
  const pad = n => n.toString().padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  return `${year}-${month}-${day}`;
};

export const getDateRange = view_limit_name => {
  let startDate = null;
  let endDate = null;

  const baseDate = new Date();
  const addDays = (date, days) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

  switch (view_limit_name.toLowerCase()) {
    case 'today':
      startDate = formatDate(baseDate);
      endDate = formatDate(baseDate);
      break;

    case 'today and future':
      startDate = formatDate(baseDate);
      endDate = formatDate(addDays(baseDate, 365));
      break;

    case 'today and tomorrow':
    case 'current and next call':
      startDate = formatDate(baseDate);
      endDate = formatDate(addDays(baseDate, 1));
      break;

    case 'current and next two upcoming calls':
      startDate = formatDate(baseDate);
      endDate = formatDate(addDays(baseDate, 2));
      break;

    case 'current and next three upcoming calls':
      startDate = formatDate(baseDate);
      endDate = formatDate(addDays(baseDate, 3));
      break;

    case 'yesterday open + today':
      startDate = formatDate(addDays(baseDate, -1));
      endDate = formatDate(baseDate);
      break;

    default:
      startDate = formatDate(baseDate);
      endDate = formatDate(baseDate);
      break;
  }

  return {startDate, endDate};
};

/**
 * The days the default Work Orders list covers: the tech's view limit, plus
 * one day back - the same window fetchWoListBasedOnTech / fetchOpenWoListBasedOnTech
 * read from SQLite.
 */
export const getDefaultListWindow = () => {
  const viewLimit = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT];
  const range = getDateRange(getDateRelativeToToday(viewLimit));
  return {startDate: shiftDateString(range.startDate, -1), endDate: range.endDate};
};

/**
 * transformWorkOrders filter for the default list. A work order downloaded from
 * the calendar for another day stays in the store (and SQLite), but the
 * default list - no date filter, no search - only shows the window's days.
 */
export const defaultListWindowFilter = () => {
  const {startDate, endDate} = getDefaultListWindow();
  return row => {
    const day = String(row?.scheduled ?? '').slice(0, 10);
    // No date on the row (no Technician entry in its details): SQLite already
    // picked it by date, so keep it.
    return !day || (day >= startDate && day <= endDate);
  };
};

export async function fetchWoList(techcode) {
  const {
    assignments,
    addAssignmentWithDetails,
    transformWorkOrders
  } = useWorkOrderListStore.getState();
  try {
    const network = await InternetConnectionCheck();
    const woList = await fetchWoListBasedOnTech();
    // Run all work order fetches in parallel
        const workOrdersToFetch = woList.filter(
      (wo) => !assignments[wo.assignment_id]
    );

    if (!workOrdersToFetch.length) return;

    
    const fetchedWorkOrders = await Promise.all(
      workOrdersToFetch.map(async wo => {
        try {
          const workorder = await fetchDetails(
            MathTruncHandler(wo.work_order_id),
            wo.customer_id,
            wo.interface_number,
            wo.assignmentStatus || '',
            wo.assignment_id,
            wo.reference_type
          );

          return workorder;
        } catch (error) {
          return null;
        }
      }),
    );
    // Run selectAll functions concurrently
    await Promise.all([selectAllEquipmentTypes(), selectAllManufactureTypes()]);

      fetchedWorkOrders
      .filter(Boolean)
      .forEach((wo) => {
        addAssignmentWithDetails(wo);
      });
    transformWorkOrders({ network, filterFn: defaultListWindowFilter() });
    // Filter out null work orders in case of any fetch failures
    return fetchedWorkOrders.filter(Boolean);
  } catch (error) {
    throw error;
  }
}

export async function fetchOpenWoList() {
  const {
    assignments,
    addAssignmentWithDetails,
    transformWorkOrders
  } = useWorkOrderListStore.getState();

  try {
    const woList = await fetchOpenWoListBasedOnTech();
    const network = await InternetConnectionCheck();
    // Only fetch work orders not already stored
    const workOrdersToFetch = woList.filter(
      (wo) => !assignments[wo.assignment_id]
    );
    if (!workOrdersToFetch.length) return;

    const fetchedWorkOrders = await Promise.all(
      workOrdersToFetch.map(async (wo) => {
        try {
          return await fetchDetails(
            MathTruncHandler(wo.work_order_id),
            wo.customer_id,
            wo.interface_number,
            wo.assignmentStatus || '',
            wo.assignment_id,
            wo.reference_type
          );
        } catch (error) {
          console.error(error, 'Error fetching work order details');
          throw error;
        }
      })
    );
    // Insert one by one (normalized)
    fetchedWorkOrders
      .filter(Boolean)
      .forEach((wo) => {
        addAssignmentWithDetails(wo);
      });
    transformWorkOrders({ network, filterFn: defaultListWindowFilter() });
  } catch (error) {
    throw error;
  } finally {
    // cleanup if needed
  }
}


export async function insertSingleAssignmentWithDetails(wo) {
  const Tech_Id = await useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  const assignment = wo?.workOrderResponse?.data?.assignmentData?.find(
    tech => tech.technician_code == Tech_Id
  );
if (!assignment) {
    console.warn('No matching assignment found for technician_code:', Tech_Id);
    return;
  }
  const woObject = {
    ...assignment,
    customer_id: wo?.workOrderResponse?.data?.customer_id || 0
  };
  const {
    addAssignmentWithDetails,
  } = useWorkOrderListStore.getState();

  try {
    const fetchedWorkOrder = await fetchDetails(
      MathTruncStringHandler(woObject?.work_order_id),
      woObject?.customer_id,
      woObject?.interface_number,
      woObject?.status || '',
      woObject?.assignment_id,
      woObject?.reference_type
    );
    if (fetchedWorkOrder) {
      const viewLimit = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT];
      const technicianDate = getDateRelativeToToday(viewLimit);
      const presentDateRange = getDateRange(technicianDate);
      const windowStartDate = shiftDateString(presentDateRange.startDate, -1);
      const scheduledDate = fetchedWorkOrder?.Technician?.[0]?.scheduled;

      const isWithinCurrentListWindow =
        !!scheduledDate &&
        scheduledDate >= windowStartDate &&
        scheduledDate <= presentDateRange.endDate;

      if (isWithinCurrentListWindow) {
        addAssignmentWithDetails(fetchedWorkOrder);
      }

      return MathTruncStringHandler(woObject?.assignment_id);
    }
    return null;
  } catch (error) {
    console.error(error, 'rightiejqtert>>>>>');
    throw error;
  }
}

// Helper function to format date as MM-DD-YYYY

export const getadditionalFields = (wono, additionalFields) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order WHERE work_order_id = ?',
        [MathTruncHandler(wono)],
        (_tx, results) => {
          if (results.rows.length > 0) {
            const workOrderDetails = results.rows.item(0);
            const updatedFields = additionalFields?.map((field, i) => {
              const fieldName = field?.master_field;
              const updatedValue = workOrderDetails[fieldName] ?? '';

              return {...field, value: updatedValue};
            })?.sort((a, b) => (a?.order ?? a?.field_id ?? Infinity) - (b?.order ?? b?.field_id ?? Infinity));

            resolve(updatedFields);
          } else {
            resolve([]);
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const getStatusData = async (newStatus) => {
  return new Promise((resolve, reject) => {
    if (!newStatus) {
      resolve([]);
      return;
    }

    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM status WHERE status = ?',
        [newStatus],
        (_tx, results) => {
          if (results.rows.length > 0) {
            const data = [];
            for (let i = 0; i < results.rows.length; i++) {
              data.push(results.rows.item(i));
            }
            resolve(data[0]);
          } else {
            resolve([]);
          }
        },
        (_tx, error) => {
          reject(error);
        }
      );
    });
  });
};

// The status the work order has on this device right now.
export const getLocalWorkOrderStatus = async sono => {
  const rows = await fetchWorkOrders(sono);
  return rows?.[0]?.status || null;
};


export const customerContactDetail = async contactId => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact WHERE contact_id=? AND sponsor_id=?',
          [contactId, loggedInSponsor],
          (_, {rows}) => {
            const data = [];
            for (let i = 0; i < rows.length; i++) {
              data.push(rows.item(i));
            }
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export async function fetchDetails(
  workorder,
  customer,
  interfaceNumber,
  assignmentStatus,
  assignmentId,
  refType
) {
  try {
    const [
      woDetails,
      customers,
      tags,
      equipments,
      equipmentCount,
      notesres,
      woWorkflowResponse,
    ] = await Promise.all([
      fetchWorkOrders(workorder), //done
      fetchCustomerDetails(customer), //done
      fetchTagDetails(workorder), //done
      fetchEquipmentDetails(workorder),
      fetchEquipmentCount(workorder),
      fetchDetailsPageNotes(workorder),
      fetchWorkOrderWorkflowDetails(workorder), //done
    ]);
    const woDetailsObj = woDetails[0];

    const isTaskLunch = Boolean(
      !MathTruncHandler(woDetailsObj?.work_order_id) &&
      refType === notesTagsTypes.unapplied_time
    );


    const wotechnician =
      woDetails.length > 0
        ? await fetchTechnicians(woDetailsObj.technician_code, workorder)
        : isTaskLunch ? await fetchTaskTechnicians(interfaceNumber, 0) : [];
    const contactDetailItem =
      woDetailsObj?.contact_id
        ?
        await customerContactDetail(woDetailsObj?.contact_id)
          .then(Contactitem => [Contactitem[0]])
          .catch(() => [])
        : [];

    const getStatusDataObj = await getStatusData(woDetailsObj?.status || '');
    const isRecentView = await findByRecordeRcentViewExists(
      ViewType.MEMORY_BOARD, //viewType
      woDetailsObj?.work_order_id,
      notesTagsTypes.work_order,
      woDetailsObj?.work_order_id,
    );
    const serviceOrder = {
      id: MathTruncHandler(woDetailsObj?.work_order_id) || '',
      interfacenumber: MathTruncHandler(woDetailsObj?.interface_number) || interfaceNumber || '',
      contact_id: woDetailsObj?.contact_id || '',
      description: woDetailsObj?.description || '',
      reason: woDetailsObj?.reason || '',
      name: woDetailsObj?.name || '',
      request_date: woDetailsObj?.work_order_date || '',
      problem_code: woDetailsObj?.reason || '',
      assignStatus: assignmentStatus ||'',
      status: isTaskLunch ? assignmentStatus : (getStatusDataObj?.status || woDetailsObj?.status) || '',
      isTaskLunch: isTaskLunch,
      status_data:getStatusDataObj,
      branch: woDetailsObj?.customers?.city || '',
      equipmentCount: equipmentCount ?? equipments.length,
      // library_count: attachmentsResponse,
      workflow_count: woWorkflowResponse,
      assignmentId: MathTruncStringHandler(assignmentId) || '',
      interface_number: MathTruncHandler(woDetailsObj?.interface_number) || interfaceNumber || '',
      Customer: {
        id: woDetailsObj?.customer_id || customers?.customer_id || '',
        name: customers?.name || '',
        phone: customers?.telephone || '',
        email: customers?.email || '',
        longitude: customers?.longitude || '',
        latitude: customers?.latitude || '',
        address: {
          street_1: customers?.address || '',
          street_2: customers?.address2 || '',
          city: customers?.city || '',
          state: customers?.state || '',
          zip: customers?.zip_code || '',
          country: customers?.country || '',
        },
      },
      // attachments: attachmentsResponse,
      isRecentViewExist: isRecentView,
      tags: tags?.map(tagdetail => (
        tagdetail.tag_id &&
        {
        id: tagdetail.tag_id,
        name: tagdetail.tag_data,
        color: tagdetail.color,
      }))?.filter(Boolean),
      equipments,
      notes: notesres,
      Technician: wotechnician,
      contact: contactDetailItem[0] || {},
      work_order_type: woDetailsObj?.work_order_type || '',
      work_comment:woDetailsObj?.work_comment,
      bill_comment:woDetailsObj?.bill_comment,
      email_id: woDetailsObj?.email_id || '',
      // The work order's own phone (set at create, e.g. a new customer typed on the default
      // customer); Customer.phone below is the customer record's.
      telephone: woDetailsObj?.telephone || '',
      call_type_code: woDetailsObj?.call_type_code || '',
      woAdress: {
          street_1: woDetailsObj?.address || '',
          street_2: woDetailsObj?.address2 || '',
          city: woDetailsObj?.city || '',
          state: woDetailsObj?.state || '',
          zip: woDetailsObj?.zip_code || '',
          country: woDetailsObj?.country || '',
          // Used by the work order list's route map (WoRouteMapModal).
          latitude: woDetailsObj?.num_lat || '',
          longitude: woDetailsObj?.num_lng || '',
      }
    };
    return serviceOrder;
  } catch (error) {
    throw error;
  }
}

export const getWoName = async id => {
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT name FROM work_order WHERE work_order_id = ? OR interface_number = ?',
          [id, id],
          (_, {rows}) => {
            const data = rows.item(0);
            resolve(data?.name);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getClosestOpenAssignmentByTechnician = async (
  technicianCode,
) => {
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `
        SELECT
          wo.*,
          a.assignment_id,
          a.status AS assignmentStatus,
          a.scheduled,
          a.scheduled_time,
          a.technician_code,
          a.reference_type,
          a.interface_number,
          ABS(
            strftime(
              '%s',
              a.scheduled || ' ' || substr(a.scheduled_time, 1, 8)
            ) -
            strftime('%s', 'now', 'localtime')
          ) AS time_diff
        FROM assignment a
        LEFT JOIN work_order wo
          ON wo.work_order_id = a.work_order_id
        WHERE a.technician_code = ?
          AND a.sponsor_id = ?
          AND UPPER(a.status) NOT IN ('SUSPENDED', 'DEPARTED', 'DONE')
          AND a.scheduled IS NOT NULL
          AND a.scheduled_time IS NOT NULL
        ORDER BY time_diff ASC
        LIMIT 1
        `,
        [technicianCode, loggedInSponsor],
        (_, { rows }) => {
          resolve(rows.length ? rows.item(0) : null);
        },
        (_, error) => {
          console.error('getClosestOpenAssignmentByTechnician error:', error);
          reject(error);
        },
      );
    });
  });
};

export const getOpenAssignDataViaWoid = async (workOrderId) => {
  const loggedInSponsor =
    useLoginDetailsStore.getState()?.[Strings.SPONSOR];

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `
        SELECT
          wo.*,
          a.assignment_id,
          a.status AS assignmentStatus,
          a.scheduled,
          a.scheduled_time,
          a.technician_code,
          a.reference_type,
          a.interface_number
        FROM assignment a
        LEFT JOIN work_order wo
          ON wo.work_order_id = a.work_order_id
        WHERE a.work_order_id = ?
          AND a.sponsor_id = ?
          AND UPPER(a.status) NOT IN ('SUSPENDED', 'DEPARTED', 'DONE', 'LUNCH')
        ORDER BY
          a.scheduled DESC,
          a.scheduled_time DESC
        LIMIT 1
        `,
        [workOrderId, loggedInSponsor],
        (_, { rows }) => {
          resolve(rows.length ? rows.item(0) : null);
        },
        (_, error) => {
          console.error('getOpenAssignDataViaWoid error:', error);
          reject(error);
        }
      );
    });
  });
};

export const getUUidBasedOnId = async (tableName, conditionKey, conditionValue) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT uuid_id FROM ${tableName} WHERE ${conditionKey} = ? AND sponsor_id = ?`,
          [conditionValue, loggedInSponsor],
          (_, { rows }) => {
            if (rows.length > 0) {
              resolve(rows?.item(0)?.uuid_id);
            } else {
              resolve('');
            }
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getWorkOrderColumnValues = async workOrderId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT description, work_comment, bill_comment FROM work_order WHERE work_order_id = ?',
        [MathTruncStringHandler(workOrderId)],
        (_, { rows }) => resolve(rows.length ? rows.item(0) : null),
        (_, error) => reject(error),
      );
    });
  });
};

export const getNoteBySubReferenceId = async (subReferenceId, workOrderId, type) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE sub_reference_id = ? AND work_order_id = ? AND type = ?',
        [MathTruncStringHandler(subReferenceId), MathTruncStringHandler(workOrderId), type],
        (_, { rows }) => resolve(rows.length ? rows.item(0) : null),
        (_, error) => reject(error),
      );
    });
  });
};


export const updateWoColumnsBasedOnNoteAddEdit = async (
  noteObj,
  workOrderId,
  previousSubReferenceId = null,
) => {
  try {
    const columnMap = {
      'Wo Comment': 'description',
      'Work Comment': 'work_comment',
      'Bill Comment': 'bill_comment',
    };

    const columnToUpdate = columnMap[noteObj?.type];

    if (!columnToUpdate) return;

    if (
      noteObj?.sub_reference_id == null ||
      String(noteObj.sub_reference_id).trim() === ''
    ) {
      return;
    }

    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_order WHERE work_order_id = ?',
          [MathTruncStringHandler(workOrderId)],
          (_, { rows }) => {
            const workOrder = rows.item(0);

            if (!workOrder) {
              reject(new Error('Work order not found'));
              return;
            }

            const existingValue = workOrder[columnToUpdate] || '';

            const newSubRefId = String(noteObj.sub_reference_id);

            const oldSubRefId =
              previousSubReferenceId != null &&
              String(previousSubReferenceId).trim() !== '' &&
              String(previousSubReferenceId) !== newSubRefId
                ? String(previousSubReferenceId)
                : null;

            const escapeRegex = value =>
              value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

            const createEntryRegex = subRefId =>
              new RegExp(
                `\\[${escapeRegex(subRefId)}\\s[^\\]]*\\]`,
              );

            const formattedNote = noteObj?.note?.startsWith('[')
              ? `[${newSubRefId} ${noteObj.note.slice(1)}`
              : `[${newSubRefId} ${noteObj?.note ?? ''}]`;

            const newEntryRegex = createEntryRegex(newSubRefId);

            const oldEntryRegex = oldSubRefId
              ? createEntryRegex(oldSubRefId)
              : null;

            const hasNewEntry = newEntryRegex.test(existingValue);
            const hasOldEntry = oldEntryRegex
              ? oldEntryRegex.test(existingValue)
              : false;

            let updatedValue;

            if (hasOldEntry && !hasNewEntry) {
              // Sync of an offline note: rename the temporary UUID to the
              // server sub_reference_id but keep the local text, which may
              // hold offline edits that sync after this Add.
              updatedValue = existingValue
                .replace(
                  oldEntryRegex,
                  match =>
                    `[${newSubRefId}${match.slice(1 + oldSubRefId.length)}`,
                )
                .trim();
            } else if (hasNewEntry) {
              // Update the server ID entry, and drop a stale UUID copy left
              // over from an earlier sync so the note is never listed twice.
              const withoutOld = hasOldEntry
                ? existingValue.replace(
                    new RegExp(`${oldEntryRegex.source}\\s*`),
                    '',
                  )
                : existingValue;
              updatedValue = withoutOld
                .replace(newEntryRegex, formattedNote)
                .trim();
            } else {
              // Insert note if neither ID exists.
              updatedValue = existingValue
                ? `${formattedNote} ${existingValue}`
                : formattedNote;
            }

            tx.executeSql(
              `UPDATE work_order SET ${columnToUpdate} = ? WHERE work_order_id = ?`,
              [updatedValue, MathTruncStringHandler(workOrderId)],
              (_, result) => {
                if (result?.rowsAffected > 0) {
                  tx.executeSql(
                    'SELECT assignment_id FROM assignment WHERE work_order_id = ?',
                    [MathTruncStringHandler(workOrderId)],
                    (_, { rows }) => {
                      const { updateWorkOrderField } =
                        useWorkOrderListStore.getState();

                      for (let i = 0; i < rows.length; i++) {
                        const assignmentId =
                          rows.item(i)?.assignment_id;

                        updateWorkOrderField(
                          assignmentId,
                          columnToUpdate,
                          updatedValue,
                        );
                      }

                      resolve(result);
                    },
                    (_, error) => {
                      reject(error);
                      return true;
                    },
                  );
                } else {
                  resolve(result);
                }
              },
              (_, error) => {
                reject(error);
                return true;
              },
            );
          },
          (_, error) => {
            reject(error);
            return true;
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};


export const updateWoColumnsBasedOnNoteDelete = async (noteObj, workOrderId) => {
  try {
    const noteobject = await getSelectedNoteTypeFromDb(noteObj?.note_id || noteObj?.id, noteObj?.reference_id);
    if(!noteobject?.sub_reference_id || !noteobject?.type){
      return
    }
    const columnMap = {
      'Wo Comment': 'description',
      'Work Comment': 'work_comment',
      'Bill Comment': 'bill_comment',
    };

    const columnToUpdate = columnMap[noteObj?.type || noteobject?.type];
    if (!columnToUpdate) return;

    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_order WHERE work_order_id = ?',
          [MathTruncStringHandler(workOrderId)],
          (_, { rows }) => {
            const workOrder = rows.item(0);
            if (!workOrder) {
              reject(new Error('Work order not found'));
              return;
            }

            const existingValue = workOrder[columnToUpdate] || '';

            // Check if sub_reference_id exists
            const subRefId = String(noteobject?.sub_reference_id);
            const subRefTag = `[${subRefId} `;
            const subRefExists = existingValue.includes(subRefTag);

            let updatedValue = existingValue;

            if (subRefExists) {
              const regex = new RegExp(
                `\\s*\\[${subRefId}\\s[^\\]]*\\]`
              );
              updatedValue = existingValue.replace(regex, '').trim();
            } else {
              resolve(null);
              return;
            }

            tx.executeSql(
              `UPDATE work_order SET ${columnToUpdate} = ? WHERE work_order_id = ?`,
              [updatedValue, MathTruncStringHandler(workOrderId)],
              (_, result) => {
                if (result?.rowsAffected > 0) {
                  tx.executeSql(
                    'SELECT assignment_id FROM assignment WHERE work_order_id = ?',
                    [MathTruncStringHandler(workOrderId)],
                    (_, { rows }) => {
                      const { updateWorkOrderField } = useWorkOrderListStore.getState();
                      for (let i = 0; i < rows.length; i++) {
                        const assignmentId = rows.item(i)?.assignment_id;
                        updateWorkOrderField(assignmentId, columnToUpdate, updatedValue);
                      }
                      resolve(result);
                    },
                    (_, error) => {
                      reject(error);
                      return true;
                    },
                  );
                } else {
                  resolve(result);
                }
              },
              (_, error) => reject(error),
            );
          },
          (_, error) => reject(error),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};