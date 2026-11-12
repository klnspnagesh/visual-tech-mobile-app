import db from '../SqliteMainDb';
import {idVariants} from '../../components/MathTruncHandler';
import {notesTagsTypes, ViewType} from '../../utils/constants';

// Estimate data outside the shared Workflows screen: the card counts and tags.
// The device estimate child tables use the work order column names
// (work_order_id = estimate_id, work_order_workflow_id, ...), see WorkflowParent.js.

const ESTIMATE_REFERENCE_TYPE = notesTagsTypes.estimate;

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_tx, result) => {
          const rows = [];
          for (let i = 0; i < result.rows.length; i++) {
            rows.push(result.rows.item(i));
          }
          resolve(rows);
        },
        (_tx, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

/** Tags on the estimate itself, in the {id, name, color} shape DynamicTagRow renders. */
export const fetchEstimateTags = async estimateId =>
  (
    await run('SELECT * FROM tag WHERE reference_type = ? AND reference_id = ? ORDER BY tag_data', [
      ESTIMATE_REFERENCE_TYPE,
      String(estimateId),
    ])
  ).map(tag => ({...tag, id: tag.tag_id, name: tag.tag_data}));

/**
 * The estimate's memory board note (recent_view, view_type memory board, reference_type 110),
 * or null. Drives the grey / blue "M" icon on the estimate card and Details > Info.
 */
export const fetchEstimateMemoryBoardNote = async estimateId =>
  (
    await run(
      `SELECT * FROM recent_view
        WHERE view_type = ? AND reference_type = ? AND CAST(reference_id AS TEXT) = ?
          AND TRIM(COALESCE(note, '')) <> ''
        LIMIT 1`,
      [ViewType.MEMORY_BOARD, ESTIMATE_REFERENCE_TYPE, String(estimateId)],
    )
  )[0] ?? null;

/** Counts the estimate card shows (top-level workflows, as the work order card counts them). */
export const fetchEstimateCounts = async estimateId => {
  const id = String(estimateId);
  const [counts] = await run(
    `SELECT
       (SELECT COUNT(*) FROM estimate_workflow
         WHERE work_order_id = ?
           AND (response_workflow_id IS NULL OR TRIM(response_workflow_id, '"') IN ('', '0', 'null', '[]'))) AS workflowCount,
       (SELECT COUNT(*) FROM estimate_equipment WHERE work_order_id = ?) AS equipmentCount,
       (SELECT COUNT(DISTINCT a.id) FROM attachment a
          LEFT JOIN attachment_link al ON al.attachment_id = a.id
         WHERE (a.reference_type = ? AND a.reference_id = ?)
            OR (al.reference_type = ? AND CAST(al.reference_id AS TEXT) = ?)) AS mediaCount`,
    [id, id, ESTIMATE_REFERENCE_TYPE, id, ESTIMATE_REFERENCE_TYPE, id],
  );
  return {
    workflowCount: counts?.workflowCount ?? 0,
    equipmentCount: counts?.equipmentCount ?? 0,
    mediaCount: counts?.mediaCount ?? 0,
  };
};

/**
 * Equipment linked to the estimate (estimate_equipment, work_order_id = estimate_id),
 * newest link first, with the equipment row's fields - the shape the work order
 * Equipment section passes to EquipmentCard.
 */
export const fetchEstimateEquipment = estimateId =>
  run(
    `SELECT eq.*, ee.work_order_id
       FROM estimate_equipment ee
       JOIN equipment eq ON CAST(eq.equipment_id AS TEXT) = CAST(ee.equipment_id AS TEXT)
      WHERE ee.work_order_id = ?
      ORDER BY ee.created_date DESC`,
    [String(estimateId)],
  );

/**
 * The estimate's primary contact: estimate.contact_id, or - when the estimate has
 * none (older estimates were saved with 0) - its customer's primary contact
 * (customer.contact_id), the default the server applies on save. null if neither
 * is on the device.
 */
export const fetchEstimatePrimaryContact = async estimateId =>
  (
    await run(
      `SELECT c.*
         FROM estimate e
         LEFT JOIN customer cu ON cu.customer_id = e.customer_id
         JOIN contact c ON CAST(c.contact_id AS INTEGER) = COALESCE(
              NULLIF(CAST(e.contact_id AS INTEGER), 0), CAST(cu.contact_id AS INTEGER))
        WHERE e.estimate_id IN (?, ?)
        LIMIT 1`,
      idVariants(estimateId),
    )
  )[0] ?? null;

/**
 * Everything the estimate card and Estimate Details show from the estimate's own
 * tables, read in one go so both screens share it (estimate/data/estimateChildren):
 * { workflowCount, equipmentCount, mediaCount, tags, memoryBoardNote, primaryContact, equipment }.
 */
export const fetchEstimateChildren = async estimateId => {
  const [counts, tags, memoryBoardNote, primaryContact, equipment] = await Promise.all([
    fetchEstimateCounts(estimateId),
    fetchEstimateTags(estimateId),
    fetchEstimateMemoryBoardNote(estimateId),
    fetchEstimatePrimaryContact(estimateId),
    fetchEstimateEquipment(estimateId),
  ]);
  return {...counts, tags, memoryBoardNote, primaryContact, equipment};
};

/**
 * After the server deleted an estimate (vt_estimate_delete): remove the same data
 * from the device - the estimate row, its workflows / steps / equipment, its
 * proposals, and the tags, notes, memory board, attachments and attachment links
 * on the estimate (110), its proposals (111), workflows (112) and steps (113) -
 * the same set vt_estimate_delete removes on the server. Changes to those rows
 * still waiting to sync (Transactions, server_sync = 0, keyed by the row uuid) are
 * dropped too, so a later sync cannot bring any of it back.
 * One transaction: either all of it goes or none.
 */
export const deleteEstimateLocal = async estimateId => {
  const id = String(estimateId);
  const ids = (rows, key) => rows.map(row => String(row[key]));
  const placeholders = list => list.map(() => '?').join(',') || 'NULL';

  const [workflows, steps, proposals] = await Promise.all([
    run('SELECT work_order_workflow_id FROM estimate_workflow WHERE work_order_id = ?', [id]),
    run('SELECT work_order_workflow_step_id FROM estimate_workflow_step WHERE work_order_id = ?', [id]),
    run(
      `SELECT proposal_id FROM proposal
        WHERE UPPER(TRIM(COALESCE(reference_type, ''))) IN ('110', 'ESTIMATE', 'ESTIMATES')
          AND CAST(reference_id AS TEXT) = ?`,
      [id],
    ),
  ]);
  const workflowIds = ids(workflows, 'work_order_workflow_id');
  const stepIds = ids(steps, 'work_order_workflow_step_id');
  const proposalIds = ids(proposals, 'proposal_id');

  // (reference_type, reference_ids) pairs that belong to this estimate
  const owned = [
    [ESTIMATE_REFERENCE_TYPE, [id]],
    [notesTagsTypes.proposal, proposalIds],
    [notesTagsTypes.estimate_workflow, workflowIds],
    [notesTagsTypes.estimate_workflow_step, stepIds],
  ].filter(([, list]) => list.length > 0);
  const ownedWhere = (typeCol, idCol) =>
    owned
      .map(([, list]) => `(${typeCol} = ? AND CAST(${idCol} AS TEXT) IN (${placeholders(list)}))`)
      .join(' OR ');
  const ownedParams = owned.flatMap(([type, list]) => [type, ...list]);

  const attachments = await run(
    `SELECT id FROM attachment WHERE ${ownedWhere('reference_type', 'reference_id')}`,
    ownedParams,
  );
  const attachmentIds = ids(attachments, 'id');

  // uuids of the rows going away = client_id of their queued, unsynced changes
  const uuidRows = await Promise.all(
    ['tag', 'note', 'recent_view', 'attachment'].map(table =>
      run(
        `SELECT uuid_id FROM ${table}
          WHERE uuid_id IS NOT NULL AND (${ownedWhere('reference_type', 'reference_id')})`,
        ownedParams,
      ),
    ),
  );
  const estimateUuid = (await run('SELECT uuid_id FROM estimate WHERE estimate_id IN (?, ?)', idVariants(id)))[0]
    ?.uuid_id;
  const pendingClientIds = [
    ...new Set([...uuidRows.flat().map(row => String(row.uuid_id)), estimateUuid].filter(Boolean)),
  ];

  const statements = [
    attachmentIds.length && [
      `DELETE FROM attachment_link WHERE CAST(attachment_id AS TEXT) IN (${placeholders(attachmentIds)})`,
      attachmentIds,
    ],
    [`DELETE FROM attachment_link WHERE ${ownedWhere('reference_type', 'reference_id')}`, ownedParams],
    attachmentIds.length && [
      `DELETE FROM attachment WHERE CAST(id AS TEXT) IN (${placeholders(attachmentIds)})`,
      attachmentIds,
    ],
    [`DELETE FROM tag WHERE ${ownedWhere('reference_type', 'reference_id')}`, ownedParams],
    [`DELETE FROM note WHERE ${ownedWhere('reference_type', 'reference_id')}`, ownedParams],
    [`DELETE FROM recent_view WHERE ${ownedWhere('reference_type', 'reference_id')}`, ownedParams],
    proposalIds.length && [
      `DELETE FROM proposal WHERE CAST(proposal_id AS TEXT) IN (${placeholders(proposalIds)})`,
      proposalIds,
    ],
    ['DELETE FROM estimate_workflow_step WHERE work_order_id = ?', [id]],
    ['DELETE FROM estimate_workflow WHERE work_order_id = ?', [id]],
    ['DELETE FROM estimate_equipment WHERE work_order_id = ?', [id]],
    ['DELETE FROM estimate WHERE estimate_id IN (?, ?)', idVariants(id)],
    pendingClientIds.length && [
      `DELETE FROM Transactions
        WHERE server_sync = 0 AND client_id IN (${placeholders(pendingClientIds)})`,
      pendingClientIds,
    ],
  ].filter(Boolean);

  await new Promise((resolve, reject) => {
    db.transaction(
      tx => statements.forEach(([sql, params]) => tx.executeSql(sql, params)),
      reject,
      resolve,
    );
  });
  return {attachmentIds, proposalIds, workflowIds, stepIds, pendingClientIds};
};
