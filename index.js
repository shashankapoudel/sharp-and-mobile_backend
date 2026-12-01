// require("dotenv").config();

// const express = require("express");
// const cors = require("cors");

// const app = express();

// app.use(express.json());

// app.use(
//   cors({
//     origin: process.env.FRONTEND_URL,
//   }),
// );

// const bookingRoutes = require("./src/routes/bookingRoutes");

// app.use("/api/booking", bookingRoutes);

// app.get("/", (req, res) => {
//   res.json({
//     success: true,
//     message: "Analog Booking API is running",
//   });
// });

// const PORT = process.env.PORT || 8000;

// app.listen(PORT, () => {
//   console.log(`Server running on port ${PORT}`);
// });

require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://analog26.au",
  "https://www.analog26.au",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());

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
