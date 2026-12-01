require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(express.json());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
  }),
);

const bookingRoutes = require("./src/routes/bookingRoutes");

app.use("/api/booking", bookingRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Analog Booking API is running",
  });
});

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
