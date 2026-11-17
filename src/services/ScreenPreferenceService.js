import { middlewareApi } from './ApiClient';
import { useLoginDetailsStore } from '../store/globalStore';
import { updateScreenPreferenceLevels } from '../store/screenPreferencesStore';
import Strings from '../utils/Strings';

// The integration, sponsor and division screen preferences -- the same three calls the web makes
// (common_header.js loadScreenPreferences): the sponsor record, its integration
// (integration_third_party, by the sponsor's third_party_id) and its divisions (this login's division).
// The role and user levels come with the permissions call (AuthService.fetchRolePermissionsAsync).
// A failed call leaves the names that are already stored; it never blocks the login.
const first = (data) => (Array.isArray(data) ? data[0] : data);

export const loadScreenPreferences = async () => {
  const login = useLoginDetailsStore.getState();
  const sponsorId = login[Strings.SPONSOR];
  const divisionId = String(login[Strings.COMPANYID] ?? '');
  if (!sponsorId) return;

  try {
    const sponsorRes = await middlewareApi.get(`/Maintenance/get/sponsor?sponsor_id=${encodeURIComponent(sponsorId)}`);
    const sponsor = sponsorRes?.data?.data?.sponsor ?? first(sponsorRes?.data?.data);

    const [integrationRes, divisionsRes] = await Promise.all([
      sponsor?.third_party_id
        ? middlewareApi.get(`/Maintenance/integrationthirdparty/list/or/id?thirdpartyId=${encodeURIComponent(sponsor.third_party_id)}`)
        : null,
      divisionId
        ? middlewareApi.get(`/Maintenance/companyDetails/fetch?sponsorId=${encodeURIComponent(sponsorId)}`)
        : null,
    ]);
    const integration = first(integrationRes?.data?.data ?? integrationRes?.data);
    const divisions = divisionsRes?.data?.data ?? divisionsRes?.data;
    const division = Array.isArray(divisions)
      ? divisions.find((d) => String(d?.division_id) === divisionId)
      : null;

    updateScreenPreferenceLevels({
      integration: integration?.screen_preferences ?? null,
      sponsor: sponsor?.screen_preferences ?? null,
      division: division?.screen_preferences ?? null,
    });
  } catch (error) {
    console.error('loadScreenPreferences failed:', error?.message);
  }
};
