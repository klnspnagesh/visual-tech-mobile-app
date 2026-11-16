// The Visual Tech Survey package flag for the login's packageAccess.
//
// The login API returns the user's packages in `user_packages` (sponsor package AND
// assigned to the user), but packageAccess has no survey flag of its own. So the flag
// is taken from packageAccess.hasSurvey when the API sends one, else from whether
// user_packages contains the Visual Tech Survey package. Matched by name, like the
// API's own flags, because package ids differ between environments.
export const SURVEY_PACKAGE = 'Visual Tech Survey';

export const withSurveyFlag = (packageAccess, userPackages) => {
  const access = packageAccess && typeof packageAccess === 'object' ? { ...packageAccess } : {};
  if (typeof access.hasSurvey !== 'boolean') {
    access.hasSurvey =
      Array.isArray(userPackages) && userPackages.some(p => p?.description === SURVEY_PACKAGE);
  }
  return access;
};
