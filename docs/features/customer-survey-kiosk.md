# Customer survey on device (kiosk)

At the end of a job the technician hands the phone or tablet to the customer, who fills in a survey
on the device. The response is saved against that work order and its customer.

Part of VT Survey v2. Server side: middleware `/api/Survey` (`GetKioskSurveys`, `GetPublicSurvey`,
`SubmitSurveyResponse`); surveys and kiosk links are built in the web Survey builder.

---

## 1. Instructions (setup and how it works)

### Who sees it

The **Customer survey** item in a work order's header menu (the three dots) appears only when **both** hold:

1. **Package.** The user has the **Visual Tech Survey** package: their sponsor has the package and the user
   is assigned to it. The app reads this from the login response (`packageAccess.hasSurvey`). Without it
   the item is not shown at all. The middleware enforces the same rule: `GET /api/Survey/GetKioskSurveys`
   answers `success:false, package_required:true` ("Your account does not include Visual Tech Survey."),
   and the app shows that message and returns to the work order.
2. **Role permission** `workOrders.details.customerSurvey` is on for the user's role (or a per-user override).

A user who has just been given the package must log in again for the app to pick it up.

### What the office sets up (web)

1. Build the survey in the web Survey builder. Supported on the device: Multiple choice, Checkbox,
   Dropdown, Comment box, Single text box, Star rating, Slider, Matrix rating, Ranking, Signature.
   Other types show "This question can only be answered on the web survey page."
2. Optional skip logic per question (`skip_to`, `end_survey`, `disqualify`), a thank-you page and a
   disqualification page.
3. Publish a **kiosk** link and keep it open. Only surveys with an open kiosk link are listed on the device.
   A link password is optional; the technician tells the customer the password (or types it).

### How it behaves on the device

- One question per page (or one group, when the builder groups questions), with "Page X of Y" and a
  progress bar. Large touch targets for a customer.
- Required questions must be answered before Next / Submit. Questions skipped by logic disappear and are
  not required. A disqualifying answer turns Next into **Finish** and skips the required check.
- The response is sent with: the answers, `completed: true`, start time and seconds taken, the work order
  and customer ids, the customer name, `source: "mobile_kiosk"` and device details (phone/tablet, OS and
  version, app version, time zone, language, screen size).
- Nothing is stored on the device. No resume token is kept: every kiosk session is a new respondent.
- **No connection:** the app says so and keeps the answers on screen; tap **Try again** once online. If
  the survey is left (close button, Leave), the answers are lost.
- A work order created offline and not yet synced cannot be linked: the app asks to sync first and keeps
  the answers.
- The customer cannot swipe back or press Android back out of the survey without a "Leave the survey?"
  confirmation.

---

## 2. User manual: Customer survey

**Before you start:** your account needs the **Visual Tech Survey** package and your role needs the
*Customer survey* permission. If you don't see **Customer survey** in the work order menu, ask your office.

**To give a customer a survey**

1. Open the work order.
2. Tap the **three dots** at the top right, then **Customer survey**.
3. If your company has more than one survey for the device, tap the one to use. If there is only one, it
   opens straight away.
4. Hand the device to the customer.

**The customer**

1. Reads the survey name and the first question.
2. Answers each page and taps **Next**. Questions marked **\*** must be answered.
3. On the last page taps **Submit** (or **Finish**). If the survey has a password, they enter it first.
4. Sees the thank-you page, then taps **Hand back to technician**.

**When something goes wrong**

| Message | What to do |
|---|---|
| "Your account does not include Visual Tech Survey." | Your account lacks the package. Tap OK to return to the work order and contact your office. |
| "No surveys to show" | No survey has an open device (kiosk) link. Ask your office to publish one. |
| "This survey is closed." (or another message when opening) | The link was closed. Tap **Hand back to technician**. |
| "No internet connection..." | The answers are kept. Reconnect, then tap **Try again**. |
| "Incorrect password." | Enter the right survey password and tap **Submit** again. |
| "You already took this survey." | The survey allows one response; nothing more to do. |

---

## 3. Playthrough (sample data)

Sample data only: work order **WO-10452 "AC not cooling"**, customer **Jane Sample**, survey
**"After your visit"** with three questions:

| # | Question | Type | Required | Logic |
|---|---|---|---|---|
| 1 | Was the technician on time? | Multiple choice: Yes / No / N/A | Yes | No -> skip to 3; N/A -> disqualify |
| 2 | How would you rate the visit? | Star rating, 5 stars | Yes | |
| 3 | Anything else you'd like to tell us? | Comment box | No | |

**Run 1: a complete response**

1. Log in as technician **Sam Tech** (account with the Visual Tech Survey package).
2. Open **WO-10452**. Tap the three dots > **Customer survey**. "After your visit" opens (the only kiosk survey).
3. Hand the device to Jane. The screen shows "After your visit", "Page 1 of 3".
4. Jane taps **Next** without answering: "This question needs an answer." appears under question 1.
5. Jane taps **Yes**, then **Next**. "Page 2 of 3".
6. Jane taps the **4th star**, then **Next**. "Page 3 of 3".
7. Jane types "Very tidy work, thanks." and taps **Submit**.
8. "Thank you!" shows. Jane taps **Hand back to technician**; Sam is back on WO-10452.
9. In the web Survey results: one response, status *complete*, source *mobile_kiosk*, work order WO-10452,
   customer Jane Sample, answers Yes / 4 / "Very tidy work, thanks.".

**Run 2: skip logic**

1. Open the survey again from WO-10452. Jane taps **No**. The progress changes to "Page 1 of 2".
2. **Next** goes straight to question 3; question 2 is skipped and not required. **Submit**.
3. The saved response has only questions 1 and 3.

**Run 3: disqualified**

1. Open the survey again. Jane taps **N/A**. The button now reads **Finish**.
2. **Finish** shows the disqualification page ("Thanks for your time"). The response is saved as *disqualified*.

**Run 4: no connection**

1. Open the survey, answer No, Next, type "Offline test".
2. Turn on airplane mode, tap **Submit**: "No internet connection... Your answers are kept on this device."
3. Turn airplane mode off, tap **Try again**: "Thank you!".

**Run 5: no package**

1. Log in as **Pat NoPackage** (sponsor without Visual Tech Survey). Open WO-10452 > three dots:
   **Customer survey** is not in the menu.
