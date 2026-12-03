// const { randomUUID } = require("crypto");
// const squareRequest = require("../utils/squareApi");

// async function findOrCreateCustomer(name, phone) {
//   const normalizedPhone = phone.replace(/[\s()-]/g, "");

//   if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
//     throw new Error(
//       "Please enter your phone number with its international country code.",
//     );
//   }

//   const search = await squareRequest("/v2/customers/search", "POST", {
//     query: {
//       filter: {
//         phone_number: {
//           exact: normalizedPhone,
//         },
//       },
//     },
//     limit: 10,
//   });

//   if (search.customers?.length) {
//     return search.customers[0].id;
//   }

//   const parts = name.trim().split(/\s+/);

//   const result = await squareRequest("/v2/customers", "POST", {
//     idempotency_key: randomUUID(),
//     given_name: parts[0],
//     family_name: parts.slice(1).join(" ") || undefined,
//     phone_number: normalizedPhone,
//   });

//   return result.customer.id;
// }

// module.exports = findOrCreateCustomer;

const { randomUUID } = require("crypto");
const squareRequest = require("../utils/squareApi");

function normalizeAustralianPhone(value) {
  let phone = String(value || "").replace(/[\s()-]/g, "");

  // 0412345678 → +61412345678
  if (/^04\d{8}$/.test(phone)) {
    phone = "+61" + phone.substring(1);
  }

  // 412345678 → +61412345678
  else if (/^4\d{8}$/.test(phone)) {
    phone = "+61" + phone;
  }

  // 61412345678 → +61412345678
  else if (/^614\d{8}$/.test(phone)) {
    phone = "+" + phone;
  }

  if (!/^\+614\d{8}$/.test(phone)) {
    throw new Error("Please enter a valid Australian mobile number.");
  }

  return phone;
}

async function findOrCreateCustomer(name, phone) {
  const normalizedPhone = normalizeAustralianPhone(phone);

  const search = await squareRequest("/v2/customers/search", "POST", {
    query: {
      filter: {
        phone_number: {
          exact: normalizedPhone,
        },
      },
    },
    limit: 10,
  });

  if (search.customers?.length) {
    return search.customers[0].id;
  }

  const parts = name.trim().split(/\s+/);

  const result = await squareRequest("/v2/customers", "POST", {
    idempotency_key: randomUUID(),
    given_name: parts[0],
    family_name: parts.slice(1).join(" ") || undefined,
    phone_number: normalizedPhone,
  });

  return result.customer.id;
}

module.exports = findOrCreateCustomer;
