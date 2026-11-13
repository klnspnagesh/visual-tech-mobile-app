# VTM-survey-kiosk: Customer survey on device (kiosk)

Staged here for `visual-tech-appium` (same branch name, `VTM-survey-kiosk`): copy `test/flows/` and
`test/specs/` into that repo, align the helpers with its own (login, open work order), and run it there.
Not runnable from `visual-tech-mobile-app`, which has no Appium/WDIO setup.

## Prerequisites (test data, DEV)

| Item | Value |
|---|---|
| Tech A | role with `workOrders.details.customerSurvey` ON, user assigned to the **Visual Tech Survey** package (`packageAccess.hasSurvey: true`) |
| Tech B | same role, sponsor WITHOUT the Visual Tech Survey package (`hasSurvey: false`) |
| Tech C | Survey package, role with `workOrders.details.customerSurvey` OFF |
| Work order | `E2E-SURVEY-WO` assigned to Tech A, customer `E2E Survey Customer` |
| Survey 1 | "E2E After your visit", open, one OPEN kiosk link, questions: q1 multiple choice (Yes / No / N/A; No -> skip to q3, N/A -> disqualify, required), q2 star rating 5 (required), q3 comment box |
| Survey 2 | "E2E Closed survey" whose kiosk link is CLOSED after the list loads (or a second open link closed for point 5) |
| Survey 3 | "E2E Password survey", kiosk link password `kiosk-e2e` |

Credentials come from the test repo's env/secrets, never from this file.

## Points

1. **Entry point shown (allowed).** Tech A opens `E2E-SURVEY-WO` > header dots > `work_order_header_customer_survey` is visible.
2. **Entry point hidden without the package (denied).** Tech B: header dots > `work_order_header_customer_survey` does not exist.
3. **Entry point hidden without the permission (denied).** Tech C: same, not present.
4. **Complete a survey.** Tech A > Customer survey > pick "E2E After your visit" (`survey_kiosk_list_item_<n>`) >
   Next without answering shows `survey_kiosk_required_message_0` > Yes > Next > 4 stars > Next > type a comment >
   Submit > `survey_kiosk_done` with the thank-you page > `survey_kiosk_hand_back_button` returns to the work order.
5. **Skip logic.** Answer No: progress reads "Page 1 of 2"; Next goes straight to q3 (`survey_kiosk_question_2`).
6. **Disqualify.** Answer N/A: the button reads Finish; submit shows the disqualification page.
7. **Wrong password (refused).** Survey 3: Submit without a password shows "Enter the survey password.";
   a wrong one shows `survey_kiosk_submit_error`; the answers stay; the right one completes.
8. **Closed survey (refused).** Opening a survey whose kiosk link is closed shows `survey_kiosk_load_error`
   with the server message and `survey_kiosk_hand_back_button`.
9. **Offline (refused, kept).** Airplane mode before Submit: `survey_kiosk_offline_banner`, answers kept;
   network back on > `survey_kiosk_retry_submit_button` completes.
10. **Package refused by the server.** With a stale login that still shows the item (Tech B logged in before the
    package was removed): Customer survey shows the "Your account does not include Visual Tech Survey." alert,
    OK returns to the work order.

Check after points 4-7 in the web Survey results: one response each, source `mobile_kiosk`, linked to
`E2E-SURVEY-WO` and its customer, status complete / disqualified as expected.
