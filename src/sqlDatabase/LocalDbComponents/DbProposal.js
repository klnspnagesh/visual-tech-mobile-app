import db from '../SqliteMainDb';
import {insertOrReplaceCrticalData} from '../DownloadWoData';
import {PROPOSAL_REFERENCE_TYPE} from '../../services/ProposalService';
import {idVariants} from '../../components/MathTruncHandler';

// `proposal` is created by the login schema (fetchMobileSchemaAsync).

// The API adds `versions` and `line_items` (version history), which have no
// column here; the current lines come from the line items API and are kept in
// memory (screens/estimate/data/proposalData). `history` is
// stored as JSON text by the write queue; `active` as 1 / 0 so the filter
// below does not depend on how the driver binds booleans.
const toProposalRow = ({versions, line_items, ...proposal}) => ({
  ...proposal,
  active: proposal.active === false ? 0 : 1,
});

/** Insert or replace proposals from the API (save response / GET). */
export const upsertProposals = proposals =>
  insertOrReplaceCrticalData('proposal', proposals.map(toProposalRow));

const select = (sql, params) =>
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

/**
 * An estimate's active proposals, oldest first (the order they were added in).
 * 110 / ESTIMATE / ESTIMATES all mean an estimate, as on the server.
 */
export const fetchProposalsByEstimate = estimateId =>
  select(
    `SELECT * FROM proposal
      WHERE UPPER(TRIM(reference_type)) IN (?, 'ESTIMATE', 'ESTIMATES')
        AND CAST(reference_id AS TEXT) IN (?, ?) AND active = 1
      ORDER BY created_date ASC`,
    [PROPOSAL_REFERENCE_TYPE, ...idVariants(estimateId)],
  );

/** A proposal deleted on the server: hide it locally (active = 0) until the next download. */
export const deactivateProposal = proposalId =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE proposal SET active = 0 WHERE CAST(proposal_id AS TEXT) IN (?, ?)',
        idVariants(proposalId),
        () => resolve(),
        (_tx, error) => {
          reject(error);
          return false;
        },
      );
    });
  });
