import moment from 'moment';
import db from '../../../sqlDatabase/SqliteMainDb';
import {useLoginDetailsStore} from '../../../store/globalStore';
import Strings from '../../../utils/Strings';
import {CREATE_ESTIMATE_MODE, EMPTY_ESTIMATE, EMPTY_ESTIMATE_CUSTOMER, ESTIMATE_CUSTOMER_TYPE} from '../estimateConstants';
import {buildAdditionalFieldDefinitions} from './config/estimateAdditionalFields';

const firstRow = (sql, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_tx, result) => resolve(result.rows.length > 0 ? result.rows.item(0) : null),
        () => {
          resolve(null);
          return false;
        },
      );
    });
  });

// Same join toEstimateRequestData uses, so an untouched address goes back as its parts
const formatAddress = details =>
  [details?.address, details?.city, details?.state, details?.zip_code, details?.country]
    .filter(Boolean)
    .join(', ');

/**
 * Local estimate row -> CreateEstimateScreen form values for EDIT mode
 * (route.params.initialValues). Call type and status are option ids on the
 * form, so they are looked up by code / name in the local call_type and status
 * tables; additional fields map master_field -> field id from the same
 * preferences the form uses.
 *
 * The estimate keeps one customer block, so billing starts as "same as site".
 */
const toEstimateFormValues = async (row, preferences = []) => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;
  const callTypeCode = row?.call_type_code?.trim();
  const statusName = row?.status?.trim();

  const [callType, status] = await Promise.all([
    callTypeCode
      ? firstRow(
          'SELECT call_type_id FROM call_type WHERE TRIM(call_type_code) = ? AND sponsor_id = ? LIMIT 1',
          [callTypeCode, sponsorId],
        )
      : null,
    statusName
      ? firstRow('SELECT status_id FROM status WHERE TRIM(status) = ? AND sponsor_id = ? LIMIT 1', [
          statusName,
          sponsorId,
        ])
      : null,
  ]);

  const addressDetails = {
    address: row?.address || '',
    city: row?.city || '',
    state: row?.state || '',
    zip_code: row?.zip_code ?? '',
    country: row?.country || '',
    latitude: row?.latitude ?? 0,
    longitude: row?.longitude ?? 0,
  };

  const estimateDate = row?.estimate_date ? moment(row.estimate_date) : null;
  const scheduled = estimateDate?.isValid() ? estimateDate.local() : null;

  const definitions = buildAdditionalFieldDefinitions(preferences, CREATE_ESTIMATE_MODE.EDIT);
  const additionalFields = Object.fromEntries(
    definitions
      .filter(field => field.masterField)
      .map(field => [field.id, row?.[field.masterField] ?? '']),
  );

  return {
    ...EMPTY_ESTIMATE,
    name: row?.name || '',
    [ESTIMATE_CUSTOMER_TYPE.SITE]: {
      ...EMPTY_ESTIMATE_CUSTOMER,
      customer: row?.customer_id ? {id: row.customer_id, name: row?.customer_name || ''} : null,
      address: formatAddress(addressDetails),
      addressDetails,
      telephone: row?.telephone || '',
      email: row?.email_id || '',
    },
    useSiteForBilling: true,
    callTypeId: callType?.call_type_id ?? null,
    statusId: status?.status_id ?? null,
    scheduledDate: scheduled ? scheduled.format('YYYY-MM-DD') : null,
    scheduledTime: scheduled ? scheduled.format('HH:mm') : null,
    description: row?.description || '',
    additionalFields,
    contactId: Number(row?.contact_id) > 0 ? row.contact_id : null,
  };
};

export default toEstimateFormValues;
