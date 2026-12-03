require("dotenv").config();

const BASE_URL =
  process.env.SQUARE_ENVIRONMENT === "sandbox"
    ? "https://connect.squareupsandbox.com"
    : "https://connect.squareup.com";

async function getSquareServices() {
  try {
    let cursor = null;
    const services = [];

    do {
      const url = new URL(`${BASE_URL}/v2/catalog/list`);
      url.searchParams.set("types", "ITEM");

      if (cursor) {
        url.searchParams.set("cursor", cursor);
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`,
          "Square-Version": process.env.SQUARE_VERSION || "2026-11-18",
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(JSON.stringify(data.errors || data));
      }

      for (const item of data.objects || []) {
        if (item.type !== "ITEM" || !item.item_data) continue;

        const variations = item.item_data.variations || [];

        services.push({
          serviceName: item.item_data.name,
          serviceId: item.id,
          productType: item.item_data.product_type,
          variations: variations.map((variation) => ({
            variationName: variation.item_variation_data?.name,
            serviceVariationId: variation.id,
            price: variation.item_variation_data?.price_money,
          })),
        });
      }

      cursor = data.cursor;
    } while (cursor);

    console.log("\n===== SQUARE CATALOG SERVICES =====\n");
    console.log(JSON.stringify(services, null, 2));
  } catch (error) {
    console.error("Error getting Square services:", error.message);
  }
}

getSquareServices();
