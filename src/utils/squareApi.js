const SQUARE_BASE_URL =
  process.env.SQUARE_ENVIRONMENT === "sandbox"
    ? "https://connect.squareupsandbox.com"
    : "https://connect.squareup.com";

async function squareRequest(endpoint, method = "GET", body = null) {
  if (!process.env.SQUARE_ACCESS_TOKEN) {
    throw new Error("Square access token is not configured.");
  }

  const response = await fetch(`${SQUARE_BASE_URL}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`,
      "Square-Version": process.env.SQUARE_VERSION || "2026-11-18",
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("Square API error:", data);
    const error = new Error(
      data.errors?.map((e) => e.detail || e.code).join(", ") ||
        "Square request failed",
    );
    error.squareErrors = data.errors;
    error.status = response.status;
    throw error;
  }

  return data;
}

module.exports = squareRequest;
