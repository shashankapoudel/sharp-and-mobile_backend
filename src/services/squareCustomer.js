const { randomUUID } = require("crypto");
const squareRequest = require("../utils/squareApi");

async function findOrCreateCustomer(name, phone) {
  const normalizedPhone = phone.replace(/[\s()-]/g, "");

  if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
    throw new Error(
      "Please enter your phone number with its international country code.",
    );
  }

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
