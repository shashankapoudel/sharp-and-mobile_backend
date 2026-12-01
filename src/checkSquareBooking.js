require("dotenv").config();

const squareRequest = require("./utils/squareApi");

async function checkBooking() {
  try {
    const bookingId = "o1s7xqvvektzeo";

    const result = await squareRequest(`/v2/bookings/${bookingId}`, "GET");

    console.log("\nBOOKING FOUND IN SQUARE!");
    console.log("========================");

    console.log("Booking ID:", result.booking.id);
    console.log("Status:", result.booking.status);
    console.log("Start:", result.booking.start_at);
    console.log("Location:", result.booking.location_id);
    console.log("Customer:", result.booking.customer_id);
    console.log(
      "Team Member:",
      result.booking.appointment_segments?.[0]?.team_member_id,
    );
  } catch (error) {
    console.error("\nBOOKING CHECK FAILED!");
    console.error(error.message);
    console.error(error.squareErrors);
  }
}

checkBooking();
