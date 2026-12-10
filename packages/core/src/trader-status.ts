/**
 * Google Play's trader status declaration deadline, in one place.
 *
 * Source (read 2026-12-10): support.google.com/googleplay/android-developer/answer/17594752
 * "This declaration must be completed by February 1, 2027, regardless of where apps are
 * targeted or distributed", to support "Google Play's transition to an online marketplace
 * model in the EEA and the UK effective March 1, 2027". Developers who don't distribute in
 * the EEA or the UK can declare as a non-trader. There is no Play API for the declaration,
 * so GPC can only remind.
 */
export const TRADER_STATUS = {
  declareByLabel: "February 1, 2027",
  marketplaceFromLabel: "March 1, 2027",
  helpUrl: "https://support.google.com/googleplay/android-developer/answer/17594752",
} as const;
