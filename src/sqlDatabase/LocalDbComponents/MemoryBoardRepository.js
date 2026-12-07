import { MathTruncHandler, MathTruncStringHandler, idVariants } from '../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../store/globalStore';
import {equipement_type, notesTagsTypes, TERMINAL_ASSIGNMENT_STATUSES} from '../../utils/constants';
import Strings from '../../utils/Strings';
import db from '../SqliteMainDb';
import {isEstimateParent} from '../../screens/workflow/WorkflowParent';

// ======================================================
// FETCH MEMORY BOARD DETAILS
// ======================================================

// The logged-in technician's assignment on a work order (`woIdColumn`). A work
// order can carry several (e.g. a suspended visit and a new open one), so an
// active assignment wins over a SUSPENDED / DEPARTED / DONE one, then the most
// recent. Binds one parameter: the technician code.
const preferredAssignmentIdSql = woIdColumn => `(
  SELECT a.assignment_id
  FROM assignment a
  WHERE a.work_order_id = ${woIdColumn}
    AND a.technician_code = ?
  ORDER BY
    CASE WHEN UPPER(a.status) IN (${TERMINAL_ASSIGNMENT_STATUSES.map(s => `'${s}'`).join(', ')}) THEN 1 ELSE 0 END,
    date(a.scheduled) DESC,
    CAST(a.assignment_id AS INTEGER) DESC
  LIMIT 1
)`;

const fetchSingeResultSet = request => {

  const refType = [
    {id: 10, return: 'CUSTOMER'},
    {id: 100, return: 'WORKORDER'},
    {id: 11, return: 'EQUIPMENT'},
    {id: 101, return: 'WORKFLOW'},
  ];

  const getEquipType = value =>
    equipement_type.find(item => item.equipment_type_id === value);

  return new Promise(async (resolve, reject) => {
    try {

      const results = [];

      for (const requestBody of request) {

        if (
          requestBody?.reference_id == null ||
          requestBody?.reference_type == null
        ) {
          continue;
        }

        // ✅ Normalize id (fixes iOS '2323.0' bug)
        const cleanId = MathTruncHandler(requestBody.reference_id);

        const referenceType = refType.find(
          it => it.id === requestBody.reference_type
        )?.return;
        if (!referenceType) continue;

        let query = '';
        let params =referenceType === 'WORKFLOW' ? [MathTruncStringHandler(cleanId)] : [cleanId];
        const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

        // ---------------- WORKFLOW ----------------
        if (referenceType === 'WORKFLOW') {
          query = `SELECT wow.work_order_id, wow.label_workflow AS workflow_label, wow.note AS workflow_note, wo.customer_id, wo.status, wo.interface_number, c.name AS customer_name, ${preferredAssignmentIdSql('wow.work_order_id')} AS assignment_id FROM work_order_workflow wow LEFT JOIN work_order wo ON wow.work_order_id = wo.work_order_id LEFT JOIN customer c ON wo.customer_id = c.customer_id WHERE wow.work_order_workflow_id = ?`;
          params = [techId, ...params];
        }

        // ---------------- EQUIPMENT ----------------
        else if (referenceType === 'EQUIPMENT') {
         query = `
    SELECT
      rv.*,
      rv.note AS recent_view_note,    
      eq.*,
      eq.note AS equipment_note       
    FROM recent_view rv
    LEFT JOIN equipment eq
      ON rv.reference_id = eq.equipment_id
    WHERE eq.equipment_id = ?
  `;
        }

        // ---------------- WORKORDER ----------------
        else if (referenceType === 'WORKORDER') {
          query = `
            SELECT
              wo.work_order_id,
              wo.interface_number,
              wo.status,
              wo.customer_id,
              wo.name,
              c.name AS customer_name,
              ${preferredAssignmentIdSql('wo.work_order_id')} AS assignment_id
            FROM work_order wo
            LEFT JOIN customer c
              ON wo.customer_id = c.customer_id
            WHERE wo.work_order_id = ?
          `;
          params = [techId, ...params];
        }

        // ---------------- CUSTOMER ----------------
        else if (referenceType === 'CUSTOMER') {
        query = `
                SELECT address,address_2,city,state,zip_code,country,name
                FROM customer
                WHERE customer_id=?
              `;
        }

        else {
          continue;
        }

        const row = await new Promise((res, rej) => {
          db.transaction(tx => {
            tx.executeSql(
              query,
              params,
              (_, r) => {
                if (r.rows.length > 0) {
                  res(r.rows.item(0));
                } else {
                  res(null);
                }
              },
              (_, err) => rej(err),
            );
          });
        });

        // ✅ Always keep memory item (even if join fails)
        let response = {...requestBody};
        if (row) {
          if (referenceType === 'WORKORDER') {
             response.type = 'WORKORDER';
            response.customer_id = row?.customer_id;
            response.customer_name = row?.customer_name;
            response.interface_number = row?.interface_number;
            response.status = row?.status;
            response.name = row?.name;
            response.assignment_id = row?.assignment_id;
          }

          else if (referenceType === 'WORKFLOW') {
  response.type = 'WORKFLOW';
  response.label = row?.workflow_label;   // ✅ FIXED
  response.desc = row?.workflow_note;
  response.work_order_id = row?.work_order_id;
  response.customer_id = row?.customer_id;
  response.customer_name = row?.customer_name;
  response.status = row?.status;
  response.interface_number = row?.interface_number;
  response.assignment_id = row?.assignment_id;
}

          else if (referenceType === 'EQUIPMENT') {
            response.equipment_name =
              getEquipType(row.equipment_type)?.equipment_type_name;
            response.model_number = row.model_number;
            response.serial_number = row.serial_number;
            response.recent_view_note = row?.recent_view_note;
            response.type = 'EQUIPMENT';
            response = {...response, ...row};
          }

          else if (referenceType === 'CUSTOMER') {
            response.customer_name = row.name;
            response.address = [row.address, row.city, row.state, row.country, row.zip_code].filter(Boolean).join(', ');
            response.type = 'CUSTOMER';
          }
        }
        results.push(response);
      }

      resolve(results);

    } catch (err) {
      reject(err);
    }
  });
};

export { fetchSingeResultSet };


// ======================================================
// EXISTS CHECK FUNCTIONS (FIXED TYPES)
// ======================================================

export const findByRecordeRcentViewExists = async (
  viewType,
  referenceId,
  referenceType,
  workorderId,
) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    // Estimate memory board rows have no work_order_id (reference_type 110 / 112 says what they are on)
    const isEstimate = isEstimateParent() || Number(referenceType) === notesTagsTypes.estimate;

    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT COUNT(*) AS count
           FROM recent_view
           WHERE view_type = ?
           AND reference_id IN (?, ?)
           AND reference_type = ?
           ${isEstimate ? '' : 'AND work_order_id IN (?, ?)'}
           AND sponsor_id = ?`,
          [
            viewType,
            ...idVariants(referenceId),
            referenceType,
            ...(isEstimate ? [] : idVariants(workorderId)),
            loggedInSponsor,
          ],
          (_, results) => {
            resolve(results.rows.item(0).count > 0);
          },
          (_, error) => reject(error),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};


// The work order's memory board note ('' when it has none), read from the local recent_view table.
export const getWorkOrderMemoryBoardNote = async (viewType, workorderId) => {
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return await new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT note
         FROM recent_view
         WHERE view_type = ?
         AND reference_id IN (?, ?)
         AND reference_type = ?
         AND work_order_id IN (?, ?)
         AND sponsor_id = ?
         LIMIT 1`,
        [
          viewType,
          ...idVariants(workorderId),
          notesTagsTypes.work_order,
          ...idVariants(workorderId),
          loggedInSponsor,
        ],
        (_, results) => {
          resolve(results.rows.length ? results.rows.item(0).note ?? '' : '');
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const findByCustomerRcentViewExists = async (
  viewType,
  referenceId,
  referenceType,
) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT COUNT(*) AS count 
           FROM recent_view 
           WHERE view_type = ? 
           AND reference_id IN (?, ?) 
           AND reference_type = ? 
           AND sponsor_id = ?`,
          [viewType, ...idVariants(referenceId), referenceType, loggedInSponsor],
          (_, results) => {
            resolve(results.rows.item(0).count > 0);
          },
          (_, error) => reject(error),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};


export const findByEquipmentRcentViewExists = async (
  viewType,
  referenceId,
  referenceType,
) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT COUNT(*) AS count 
           FROM recent_view 
           WHERE view_type = ? 
           AND reference_id IN (?, ?) 
           AND reference_type = ? 
           AND sponsor_id = ?`,
          [viewType, ...idVariants(referenceId), referenceType, loggedInSponsor],
          (_, results) => {
            resolve(results.rows.item(0).count > 0);
          },
          (_, error) => reject(error),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};


// ======================================================
// DELETE IF EXISTS
// ======================================================

export const findAndRemoveIfExists = async (woId, recentViewId) => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT COUNT(*) AS count 
           FROM recent_view 
           WHERE work_order_id = ? 
           AND recent_view_id = ?`,
          [woId, recentViewId],
          (_, results) => {

            if (results.rows.item(0).count > 0) {

              tx.executeSql(
                `DELETE FROM recent_view 
                 WHERE work_order_id = ? 
                 AND recent_view_id = ?`,
                [woId, recentViewId],
                () => resolve(true),
                (_, error) => reject(error),
              );

            } else {
              resolve(false);
            }
          },
          (_, error) => reject(error),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};
