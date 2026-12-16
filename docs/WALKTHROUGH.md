# Reviewer walkthrough

This walkthrough follows Noor Vale, a fictional patient, through the running application. Each screenshot shows the result of a browser action against MongoDB. Newly registered patients receive their own UHID.

| Step | What to look for | Screenshot |
| --- | --- | --- |
| 1. Sign in | Choose Admin for the entire workflow, or use a role-specific account. | [Staff sign in](walkthrough/01-sign-in.png) |
| 2. Open Overview | Review today's visits, occupied and available beds, inpatient count and pending dues. | [Hospital overview](walkthrough/02-overview.png) |
| 3. Register | The new patient profile shows the generated UHID and the option to book a visit. | [Patient registration](walkthrough/03-registration.png) |
| 4. Book the appointment | The appointment links the patient, doctor, department and time slot. | [Booked appointment](walkthrough/04-booking.png) |
| 5. Sign the consultation | The completed appointment contains the recorded findings, advice and sample prescription. | [Completed consultation](walkthrough/05-consultation.png) |
| 6. Admit and allocate | The bed board shows Noor as the occupant immediately after admission. | [Occupied bed](walkthrough/06-occupied-bed.png) |
| 7. Review unpaid discharge | A room charge and a lab charge leave ₹1,950 due. Discharge review requires settlement. | [Discharge blocked](walkthrough/07-outstanding-balance.png) |
| 8. Record payment | The payment appears in the ledger and the balance reaches zero. | [Paid bill](walkthrough/08-payment.png) |
| 9. Finalise discharge | The stay shows Discharged and retains the signed summary. | [Discharge record](walkthrough/09-discharge.png) |
| 10. Check the bed again | The same bed shows Available with an allocation action. | [Released bed](walkthrough/10-released-bed.png) |

[Return to project setup](../README.md)
