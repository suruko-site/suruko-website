/*
 * SURUKO: site settings
 * Edit only this file for business settings.
 * Never put a password, key or token here. Everything in this file is public.
 */
window.SURUKO_CONFIG = {

  /* Contact */
  contactEmail:        "hello@suruko.in",
  contactPhoneDisplay: "+91 93442 40701",

  /* Where requests and registrations are saved (Cloudflare Worker, then Airtable) */
  leadEndpoint: "https://suruko-submit.surukosubmissionform.workers.dev",

  /* Where contact messages are saved. While this is empty, the contact form
     opens the visitor's email app with the message already written. */
  contactEndpoint: "",

  /* Worker age range */
  workerAgeMin: 18,
  workerAgeMax: 35,

  /* How long an unsent request is kept on the visitor's phone */
  pendingLeadMaxAgeHours: 24
};
