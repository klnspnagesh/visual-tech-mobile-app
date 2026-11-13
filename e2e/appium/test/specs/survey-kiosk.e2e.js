/* eslint-env mocha */
/* global $, driver, expect */
/**
 * VTM-survey-kiosk: Customer survey on device (kiosk). WebdriverIO + Appium.
 * Staged in visual-tech-mobile-app for visual-tech-appium; see
 * ../flows/VTM-survey-kiosk.md for the test data and the points covered.
 *
 * Selectors are accessibility ids (`~id`): every control pairs its testID
 * with an accessibilityLabel of the same value (src/utils/AutomationTestId.js).
 * Replace loginAs / openWorkOrder with the test repo's own helpers.
 */
const USERS = {
  withSurvey: { user: process.env.E2E_SURVEY_USER, password: process.env.E2E_SURVEY_PASSWORD },
  noPackage: { user: process.env.E2E_NOPKG_USER, password: process.env.E2E_NOPKG_PASSWORD },
  noPermission: { user: process.env.E2E_NOPERM_USER, password: process.env.E2E_NOPERM_PASSWORD },
};
const WORK_ORDER = process.env.E2E_SURVEY_WO || 'E2E-SURVEY-WO';
const SURVEY = { visit: 'E2E After your visit', password: 'E2E Password survey', closed: 'E2E Closed survey' };
const SURVEY_PASSWORD = process.env.E2E_SURVEY_LINK_PASSWORD;

const id = value => $(`~${value}`);
const tap = async value => {
  const el = await id(value);
  await el.waitForDisplayed({ timeout: 20000 });
  await el.click();
};

async function loginAs({ user, password }) {
  await (await id('login_user_name_input')).setValue(user);
  await (await id('login_password_input')).setValue(password);
  await tap('login_sign_in_button');
}

async function openWorkOrder(name) {
  await (await id('work_order_list_search_input')).setValue(name);
  await tap('work_order_card_click');
}

async function openHeaderMenu() {
  await tap('workflow_action_header_dots');
}

async function openSurvey(title) {
  await openHeaderMenu();
  await tap('work_order_header_customer_survey');
  // With one kiosk survey the list opens it directly; otherwise pick it.
  const list = await id('survey_kiosk_list_screen');
  if (await list.isDisplayed().catch(() => false)) {
    const item = await $(`//*[contains(@content-desc,"survey_kiosk_list_item_")][.//*[@text="${title}"]]`);
    await item.click();
  }
  await (await id('survey_kiosk_screen')).waitForDisplayed({ timeout: 20000 });
}

describe('Customer survey on device', () => {
  describe('entry point', () => {
    it('is shown with the Visual Tech Survey package and the permission', async () => {
      await loginAs(USERS.withSurvey);
      await openWorkOrder(WORK_ORDER);
      await openHeaderMenu();
      await expect(id('work_order_header_customer_survey')).toBeDisplayed();
      await tap('work_order_header_modal_backdrop');
    });

    it('is hidden without the package (denied)', async () => {
      await driver.reloadSession();
      await loginAs(USERS.noPackage);
      await openWorkOrder(WORK_ORDER);
      await openHeaderMenu();
      await expect(id('work_order_header_customer_survey')).not.toBeExisting();
    });

    it('is hidden without the role permission (denied)', async () => {
      await driver.reloadSession();
      await loginAs(USERS.noPermission);
      await openWorkOrder(WORK_ORDER);
      await openHeaderMenu();
      await expect(id('work_order_header_customer_survey')).not.toBeExisting();
    });
  });

  describe('kiosk flow', () => {
    before(async () => {
      await driver.reloadSession();
      await loginAs(USERS.withSurvey);
      await openWorkOrder(WORK_ORDER);
    });

    it('validates, completes and hands back to the technician', async () => {
      await openSurvey(SURVEY.visit);
      await tap('survey_kiosk_next_button');
      await expect(id('survey_kiosk_required_message_0')).toBeDisplayed();
      await tap('survey_kiosk_choice_0_0'); // Yes
      await tap('survey_kiosk_next_button');
      await tap('survey_kiosk_star_1_4');
      await tap('survey_kiosk_next_button');
      await (await id('survey_kiosk_text_input_2')).setValue('E2E: great visit');
      await tap('survey_kiosk_submit_button');
      await expect(id('survey_kiosk_done')).toBeDisplayed({ wait: 20000 });
      await tap('survey_kiosk_hand_back_button');
      await expect(id('workflow_action_header_dots')).toBeDisplayed();
    });

    it('skips questions by logic', async () => {
      await openSurvey(SURVEY.visit);
      await tap('survey_kiosk_choice_0_1'); // No -> q3
      await expect($('//*[@text="Page 1 of 2"]')).toBeDisplayed();
      await tap('survey_kiosk_next_button');
      await expect(id('survey_kiosk_question_2')).toBeDisplayed();
      await expect(id('survey_kiosk_question_1')).not.toBeExisting();
      await tap('survey_kiosk_submit_button');
      await expect(id('survey_kiosk_done')).toBeDisplayed({ wait: 20000 });
      await tap('survey_kiosk_hand_back_button');
    });

    it('disqualifies and shows the disqualification page', async () => {
      await openSurvey(SURVEY.visit);
      await tap('survey_kiosk_choice_0_2'); // N/A
      await expect(id('survey_kiosk_next_button')).not.toBeExisting();
      await tap('survey_kiosk_submit_button');
      await expect(id('survey_kiosk_done_title')).toBeDisplayed({ wait: 20000 });
      await tap('survey_kiosk_hand_back_button');
    });

    it('refuses a wrong password and keeps the answers', async () => {
      await openSurvey(SURVEY.password);
      await (await id('survey_kiosk_text_input_0')).setValue('E2E: password survey');
      await (await id('survey_kiosk_password_input')).setValue('wrong-password');
      await tap('survey_kiosk_submit_button');
      await expect(id('survey_kiosk_submit_error')).toBeDisplayed({ wait: 20000 });
      await expect(id('survey_kiosk_text_input_0')).toHaveText('E2E: password survey');
      await (await id('survey_kiosk_password_input')).setValue(SURVEY_PASSWORD);
      await tap('survey_kiosk_submit_button');
      await expect(id('survey_kiosk_done')).toBeDisplayed({ wait: 20000 });
      await tap('survey_kiosk_hand_back_button');
    });

    it('keeps the answers while offline and submits on retry (Android)', async function () {
      if (!driver.isAndroid) this.skip();
      await openSurvey(SURVEY.visit);
      await tap('survey_kiosk_choice_0_1');
      await tap('survey_kiosk_next_button');
      await (await id('survey_kiosk_text_input_2')).setValue('E2E: offline');
      await driver.setNetworkConnection(1); // airplane mode
      await tap('survey_kiosk_submit_button');
      await expect(id('survey_kiosk_offline_banner')).toBeDisplayed();
      await driver.setNetworkConnection(6); // wifi + data
      await driver.pause(3000);
      await tap('survey_kiosk_retry_submit_button');
      await expect(id('survey_kiosk_done')).toBeDisplayed({ wait: 20000 });
      await tap('survey_kiosk_hand_back_button');
    });

    it('shows the server message for a closed survey', async () => {
      await openHeaderMenu();
      await tap('work_order_header_customer_survey');
      // Survey 2's kiosk link is closed by the test setup after the list loads.
      const item = await $(`//*[contains(@content-desc,"survey_kiosk_list_item_")][.//*[@text="${SURVEY.closed}"]]`);
      await item.click();
      await expect(id('survey_kiosk_load_error')).toBeDisplayed({ wait: 20000 });
      await tap('survey_kiosk_hand_back_button');
    });
  });
});
