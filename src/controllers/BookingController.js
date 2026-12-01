// const { randomUUID } = require("crypto");
// const { DateTime } = require("luxon");

// const squareRequest = require("../utils/squareApi");
// const findOrCreateCustomer = require("../services/squareCustomer");
// const SERVICES = require("../config/squareServices");

// exports.createBooking = async (req, res) => {
//   try {
//     const { name, phone, serviceId, date, time } = req.body;

//     // 1. Validate input
//     if (!name?.trim() || !phone || !serviceId || !date || !time) {
//       return res.status(400).json({
//         success: false,
//         message: "Please complete all booking fields.",
//       });
//     }

//     // 2. Validate service
//     const service = SERVICES[serviceId];

//     if (!service) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid service selected.",
//       });
//     }

//     if (
//       !service.variationId ||
//       service.variationId.startsWith("REPLACE_") ||
//       !Number.isSafeInteger(service.version) ||
//       service.version <= 0
//     ) {
//       return res.status(500).json({
//         success: false,
//         message: "Square service configuration is incomplete.",
//       });
//     }

//     // 3. Convert local date/time into a timezone-aware date
//     const appointmentDate = DateTime.fromFormat(
//       `${date} ${time}`,
//       "yyyy-MM-dd h:mm a",
//       {
//         zone: process.env.SHOP_TIMEZONE,
//       },
//     );

//     if (!appointmentDate.isValid) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid appointment date or time.",
//       });
//     }

//     if (appointmentDate <= DateTime.now().setZone(process.env.SHOP_TIMEZONE)) {
//       return res.status(400).json({
//         success: false,
//         message: "Please select a future appointment.",
//       });
//     }

//     const startAt = appointmentDate.toUTC().toISO({
//       suppressMilliseconds: true,
//     });

//     // 4. Find or create customer
//     const customerId = await findOrCreateCustomer(name.trim(), phone);

//     // 5. Verify the selected appointment time
//     const availability = await squareRequest(
//       "/v2/bookings/availability/search",
//       "POST",
//       {
//         query: {
//           filter: {
//             start_at_range: {
//               start_at: startAt,
//               end_at: appointmentDate
//                 .plus({ minutes: 1 })
//                 .toUTC()
//                 .toISO({ suppressMilliseconds: true }),
//             },

//             location_id: process.env.SQUARE_LOCATION_ID,

//             segment_filters: [
//               {
//                 service_variation_id: service.variationId,

//                 team_member_id_filter: {
//                   any: [process.env.SQUARE_TEAM_MEMBER_ID],
//                 },
//               },
//             ],
//           },
//         },
//       },
//     );

//     const slotAvailable = (availability.availabilities || []).some((slot) => {
//       return (
//         DateTime.fromISO(slot.start_at).toMillis() ===
//         appointmentDate.toMillis()
//       );
//     });

//     if (!slotAvailable) {
//       return res.status(409).json({
//         success: false,
//         message:
//           "Sorry, this appointment time is no longer available. Please choose another time.",
//       });
//     }

//     // 6. Create appointment in Square
//     const result = await squareRequest("/v2/bookings", "POST", {
//       idempotency_key: randomUUID(),

//       booking: {
//         location_id: process.env.SQUARE_LOCATION_ID,

//         customer_id: customerId,

//         start_at: startAt,

//         appointment_segments: [
//           {
//             duration_minutes: service.duration,

//             team_member_id: process.env.SQUARE_TEAM_MEMBER_ID,

//             service_variation_id: service.variationId,

//             service_variation_version: service.version,
//           },
//         ],
//       },
//     });

//     // 7. Return confirmation to frontend
//     return res.status(201).json({
//       success: true,

//       message: "Your appointment has been booked successfully!",

//       booking: {
//         id: result.booking.id,
//         status: result.booking.status,
//         customerId: customerId,
//         serviceId: serviceId,
//         date: date,
//         time: time,
//         price: service.price,
//       },
//     });
//   } catch (error) {
//     console.error("Booking integration error:", error);

//     return res.status(502).json({
//       success: false,
//       message:
//         "We could not complete your booking. Please try again or contact the shop.",
//     });
//   }
// };

const { randomUUID } = require("crypto");
const { DateTime } = require("luxon");

const squareRequest = require("../utils/squareApi");
const findOrCreateCustomer = require("../services/squareCustomer");
const SERVICES = require("../config/squareServices");

const SHOP_TIMEZONE = process.env.SHOP_TIMEZONE || "Australia/Sydney";

exports.createBooking = async (req, res) => {
  try {
    const { name, phone, serviceId, date, time } = req.body;

    // 1. Validate booking information
    if (!name?.trim() || !phone?.trim() || !serviceId || !date || !time) {
      return res.status(400).json({
        success: false,
        message: "Please complete all booking fields.",
      });
    }

    // 2. Validate Square configuration
    if (!process.env.SQUARE_LOCATION_ID || !process.env.SQUARE_TEAM_MEMBER_ID) {
      throw new Error("Square location or team member ID is missing.");
    }

    // 3. Validate selected service
    const service = SERVICES[serviceId];

    if (!service) {
      return res.status(400).json({
        success: false,
        message: "Invalid service selected.",
      });
    }

    if (
      !service.variationId ||
      service.variationId.startsWith("REPLACE_") ||
      !Number.isSafeInteger(service.version) ||
      service.version <= 0 ||
      !Number.isSafeInteger(service.duration) ||
      service.duration <= 0
    ) {
      throw new Error("Square service configuration is incomplete.");
    }

    // 4. Convert appointment date/time into Sydney timezone
    const appointmentDate = DateTime.fromFormat(
      `${date} ${time}`,
      "yyyy-MM-dd h:mm a",
      {
        zone: SHOP_TIMEZONE,
        setZone: true,
      },
    );

    if (!appointmentDate.isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment date or time.",
      });
    }

    // 5. Ensure appointment is in the future
    if (
      appointmentDate.toMillis() <=
      DateTime.now().setZone(SHOP_TIMEZONE).toMillis()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a future appointment.",
      });
    }

    // Convert appointment to UTC for Square
    const startAt = appointmentDate.toUTC().toISO({
      suppressMilliseconds: true,
    });

    // 6. Search the entire local appointment day
    // Square availability search requires at least a 24-hour range.
    const rangeStart = appointmentDate.startOf("day");
    const rangeEnd = rangeStart.plus({ days: 1 });

    const availability = await squareRequest(
      "/v2/bookings/availability/search",
      "POST",
      {
        query: {
          filter: {
            start_at_range: {
              start_at: rangeStart.toUTC().toISO({
                suppressMilliseconds: true,
              }),

              end_at: rangeEnd.toUTC().toISO({
                suppressMilliseconds: true,
              }),
            },

            location_id: process.env.SQUARE_LOCATION_ID,

            segment_filters: [
              {
                service_variation_id: service.variationId,

                team_member_id_filter: {
                  any: [process.env.SQUARE_TEAM_MEMBER_ID],
                },
              },
            ],
          },
        },
      },
    );

    // 7. Check whether the exact requested time is available
    const slotAvailable = (availability.availabilities || []).some((slot) => {
      return (
        DateTime.fromISO(slot.start_at).toMillis() ===
        appointmentDate.toUTC().toMillis()
      );
    });

    if (!slotAvailable) {
      return res.status(409).json({
        success: false,
        message:
          "Sorry, this appointment time is no longer available. Please choose another time.",
      });
    }

    // 8. Find or create customer in Square
    const customerId = await findOrCreateCustomer(name.trim(), phone.trim());

    if (!customerId) {
      throw new Error("Could not find or create Square customer.");
    }

    // 9. Create appointment in Square
    const result = await squareRequest("/v2/bookings", "POST", {
      idempotency_key: randomUUID(),

      booking: {
        location_id: process.env.SQUARE_LOCATION_ID,

        customer_id: customerId,

        start_at: startAt,

        appointment_segments: [
          {
            duration_minutes: service.duration,

            team_member_id: process.env.SQUARE_TEAM_MEMBER_ID,

            service_variation_id: service.variationId,

            service_variation_version: service.version,
          },
        ],
      },
    });

    // 10. Verify Square booking response
    if (!result.booking?.id) {
      throw new Error("Square did not return a booking ID.");
    }

    // 11. Return successful booking confirmation
    return res.status(201).json({
      success: true,

      message: "Your appointment has been booked successfully!",

      booking: {
        id: result.booking.id,

        status: result.booking.status,

        customerId,

        serviceId,

        date,

        time,

        price: service.price,
      },
    });
  } catch (error) {
    console.error("Booking integration error:", error);

    // Handle Square booking conflicts
    if (
      error.squareErrors?.some(
        (e) => e.code === "BOOKING_ALREADY_EXISTS" || e.code === "CONFLICT",
      )
    ) {
      return res.status(409).json({
        success: false,
        message:
          "This appointment time has just been booked. Please select another time.",
      });
    }

    return res.status(502).json({
      success: false,
      message:
        "We could not complete your booking. Please try again or contact the shop.",
    });
  }
};
