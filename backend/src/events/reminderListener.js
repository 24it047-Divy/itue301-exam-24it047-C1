import appointmentEvents from "./appointmentEvents.js";

let registered = false;

/**
 * Registers the async SMS reminder listener for 'appointment-booked' events.
 * Simulates a 2-second SMS dispatch with start/done timestamps and error handling.
 */
export function registerReminderListener() {
  if (registered) return;
  registered = true;

  appointmentEvents.on("appointment-booked", async (appointment) => {
    const appointmentNo = appointment?.appointmentNo || "UNKNOWN";
    const startTime = new Date().toISOString();
    console.log(`[SMS Reminder] START ${startTime} - Sending SMS for ${appointmentNo}`);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const doneTime = new Date().toISOString();
      console.log(`[SMS Reminder] DONE  ${doneTime} - SMS sent for ${appointmentNo}`);
    } catch (err) {
      const errorTime = new Date().toISOString();
      console.error(`[SMS Reminder] ERROR ${errorTime} - Failed for ${appointmentNo}:`, err);
    }
  });
}
