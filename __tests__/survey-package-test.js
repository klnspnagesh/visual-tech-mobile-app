/**
 * The Visual Tech Survey flag added to the login's packageAccess (surveyPackage.withSurveyFlag).
 */
import { withSurveyFlag, SURVEY_PACKAGE } from '../src/screens/survey/surveyPackage';

const pkg = description => ({ package_id: 1, description });

it('turns hasSurvey on when user_packages has Visual Tech Survey, keeping the other flags', () => {
  const access = withSurveyFlag({ hasAI: true }, [pkg('Visual Tech Mobile'), pkg(SURVEY_PACKAGE)]);
  expect(access).toEqual({ hasAI: true, hasSurvey: true });
});

it('leaves hasSurvey off when the package is not assigned to the user', () => {
  expect(withSurveyFlag({ hasAI: true }, [pkg('Visual Tech Mobile')]).hasSurvey).toBe(false);
  expect(withSurveyFlag({}, undefined).hasSurvey).toBe(false);
});

it("keeps the API's own hasSurvey when it sends one", () => {
  expect(withSurveyFlag({ hasSurvey: false }, [pkg(SURVEY_PACKAGE)]).hasSurvey).toBe(false);
  expect(withSurveyFlag({ hasSurvey: true }, []).hasSurvey).toBe(true);
});

it('copes with a missing packageAccess and does not change the object it was given', () => {
  const original = { hasAI: false };
  expect(withSurveyFlag(null, [pkg(SURVEY_PACKAGE)])).toEqual({ hasSurvey: true });
  withSurveyFlag(original, [pkg(SURVEY_PACKAGE)]);
  expect(original).toEqual({ hasAI: false });
});
