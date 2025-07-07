import db from '../SqliteMainDb';
import {getSponsorAync} from '../../services/SponsorService';
import {countryNameToCodeMap} from '../../utils/constants';
import {getCountryCallingCode} from 'libphonenumber-js';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';

export const localdbSponsor = async () => {
  const allSponsors = await getSponsorAync();
  const sponsorData = allSponsors?.data;

  try {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO sponsor (
                sponsor_id, 
                company_id, 
                name, 
                address, 
                address_2, 
                city, 
                state, 
                zip_code, 
                created_date, 
                modified_date, 
                created_by, 
                modified_by, 
                telephone, 
                email, 
                retain_communication, 
                integration_system, 
                integration_create_equipment, 
                common_field_mapping, 
                extra_field_mapping, 
                customer_mapping, 
                customer_extra_mapping, 
                wo_mapping, 
                wo_extra_mapping, 
                equipment_mapping, 
                equipment_extra_mapping, 
                card_catelog_order, 
                history_day, 
                setting, 
                country, 
                logo, 
                latitude, 
                longitude
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (sponsor_id) DO UPDATE SET 
                company_id = excluded.company_id, 
                name = excluded.name, 
                address = excluded.address, 
                address_2 = excluded.address_2, 
                city = excluded.city, 
                state = excluded.state, 
                zip_code = excluded.zip_code, 
                created_date = excluded.created_date, 
                modified_date = excluded.modified_date, 
                created_by = excluded.created_by, 
                modified_by = excluded.modified_by, 
                telephone = excluded.telephone, 
                email = excluded.email, 
                retain_communication = excluded.retain_communication, 
                integration_system = excluded.integration_system, 
                integration_create_equipment = excluded.integration_create_equipment, 
                common_field_mapping = excluded.common_field_mapping, 
                extra_field_mapping = excluded.extra_field_mapping, 
                customer_mapping = excluded.customer_mapping, 
                customer_extra_mapping = excluded.customer_extra_mapping, 
                wo_mapping = excluded.wo_mapping, 
                wo_extra_mapping = excluded.wo_extra_mapping, 
                equipment_mapping = excluded.equipment_mapping, 
                equipment_extra_mapping = excluded.equipment_extra_mapping, 
                card_catelog_order = excluded.card_catelog_order, 
                history_day = excluded.history_day, 
                setting = excluded.setting, 
                country = excluded.country, 
                logo = excluded.logo, 
                latitude = excluded.latitude, 
                longitude = excluded.longitude`,
        [
          sponsorData.sponsor_id,
          sponsorData.company_id,
          sponsorData.name,
          sponsorData.address,
          sponsorData.address_2,
          sponsorData.city,
          sponsorData.state,
          sponsorData.zip_code,
          sponsorData.created_date,
          sponsorData.modified_date,
          sponsorData.created_by,
          sponsorData.modified_by,
          sponsorData.telephone,
          sponsorData.email,
          sponsorData.retain_communication,
          sponsorData.integration_system,
          sponsorData.integration_create_equipment,
          JSON.stringify(sponsorData.common_field_mapping),
          JSON.stringify(sponsorData.extra_field_mapping),
          JSON.stringify(sponsorData.customer_mapping),
          JSON.stringify(sponsorData.customer_extra_mapping),
          JSON.stringify(sponsorData.wo_mapping),
          JSON.stringify(sponsorData.wo_extra_mapping),
          JSON.stringify(sponsorData.equipment_mapping),
          JSON.stringify(sponsorData.equipment_extra_mapping),
          JSON.stringify(sponsorData.card_catelog_order),
          sponsorData.history_day,
          JSON.stringify(sponsorData.setting)
            ? JSON.stringify(sponsorData.setting)
            : 0,
          sponsorData.country ? sponsorData.country : 0,
          sponsorData.logo ? sponsorData.logo : 0,
          sponsorData.latitude ? sponsorData.latitude : 0,
          sponsorData.longitude ? sponsorData.longitude : 0,
        ],
        (tx, results) => {
          tx.executeSql('SELECT * FROM sponsor', [], (_tx, RES) => {
            const sponsorArray = [];
            for (let i = 0; i < RES.rows.length; i++) {
              sponsorArray.push(RES.rows.item(i));
            }
          });
        },
        error => {},
      );
    });
  } catch (error) {}
};

export const fetchSponsorCountryDetails = async (onSuccess, onError) => {
  try {
    const sponsorId = await getUserFromStorageAsync(Strings.SPONSOR);

    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM sponsor WHERE sponsor_id = ?',
        [Number(sponsorId)],
        (_, results) => {
          if (results.rows.length > 0) {
            const techDetails = [];
            for (let i = 0; i < results.rows.length; i++) {
              techDetails.push(results.rows.item(i));
            }

            let userCountry = techDetails[0].country;

            // Normalize: if it's a full name, map to code; if it's already a code, use it
            let countryCode = countryNameToCodeMap[userCountry] || userCountry;

            // Optional: validate that it's a proper ISO country code (2-letter)
            if (countryCode.length !== 2) {
              onError?.('Invalid country code format');
              return;
            }

            const callingCode = getCountryCallingCode(countryCode);
            onSuccess({country: userCountry, callingCode});
          } else {
            onError?.('No user found');
          }
        },
        (_, error) => {
          onError?.(error);
        },
      );
    });
  } catch (err) {
    onError?.(err);
  }
};
