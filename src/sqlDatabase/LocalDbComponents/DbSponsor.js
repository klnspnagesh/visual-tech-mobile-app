import db from '../SqliteMainDb';
import {getSponsorAync} from '../../services/SponsorService';
import {getCountryCodeFromName} from '../../utils/constants';
import {getCountryCallingCode} from 'libphonenumber-js';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';

export const localdbSponsor = async () => {
  const allSponsors = await getSponsorAync();
  const sponsorData = allSponsors?.data;

  if (!sponsorData) return;

  try {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO sponsor (
          sponsor_id, company_id, name, address, address_2, city, state, zip_code,
          created_date, modified_date, created_by, modified_by, telephone, email,
          retain_communication, integration_system, integration_create_equipment,
          card_catelog_order, history_day, setting, country, logo, latitude, longitude,
          work_order_preferences, equipment_preferences, customer_preferences, contact_preferences
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(sponsor_id) DO UPDATE SET 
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
          card_catelog_order = excluded.card_catelog_order,
          history_day = excluded.history_day,
          setting = excluded.setting,
          country = excluded.country,
          logo = excluded.logo,
          latitude = excluded.latitude,
          longitude = excluded.longitude,
          work_order_preferences = excluded.work_order_preferences,
          equipment_preferences = excluded.equipment_preferences,
          customer_preferences = excluded.customer_preferences,
          contact_preferences = excluded.contact_preferences
        `,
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
          JSON.stringify(sponsorData.card_catelog_order || {}),
          sponsorData.history_day || null,
          sponsorData.setting ? JSON.stringify(sponsorData.setting) : null,
          sponsorData.country || null,
          sponsorData.logo || null,
          sponsorData.latitude || null,
          sponsorData.longitude || null,
          JSON.stringify(sponsorData.work_order_preferences || {}),
          JSON.stringify(sponsorData.equipment_preferences || {}),
          JSON.stringify(sponsorData.customer_preferences || {}),
          JSON.stringify(sponsorData.contact_preferences || {})
        ],
        (tx, results) => {
        },
        error => {
        }
      );
    });
  } catch (error) {
  }
};

export const fetchSponsorCountryDetails = async (onSuccess, onError) => {
  try {
    const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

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

            let userCountry = techDetails[0].country || 'USA';

            // Normalize: if it's a full name, map to code; if it's already a code, use it
            let countryCode = getCountryCodeFromName(userCountry) || userCountry;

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


export const fetchSponsorDetails = () => {
  return new Promise((resolve, reject) => {
    try {
      const sponsorId =
        useLoginDetailsStore.getState()?.[Strings.SPONSOR];

      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id = ?',
          [Number(sponsorId)],
          (_, results) => {
            if (results.rows.length > 0) {
              const sponsorDetails = [];

              for (let i = 0; i < results.rows.length; i++) {
                sponsorDetails.push(results.rows.item(i));
              }

              console.log(sponsorDetails, 'sponsorDetails');

              resolve(sponsorDetails); // ✅ RETURN DATA
            } else {
              reject('No sponsorDetails found');
            }
          },
          (_, error) => {
            reject(error);
          }
        );
      });
    } catch (err) {
      reject(err);
    }
  });
};