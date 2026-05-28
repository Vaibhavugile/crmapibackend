require("dotenv").config();

const express =
  require("express");

const cors =
  require("cors");

const rateLimit =
  require("express-rate-limit");

const db =
  require("./firebase");

const callsRoutes =
  require("./routes/calls");

const leadsRoutes =
  require("./routes/leads");

const callDetailsRoutes =
  require("./routes/callDetails");

const addNoteRoute =
  require("./routes/addNote");

const updateLeadRoute =
  require("./routes/updateLead");

const followupsRoute =
  require("./routes/followups");

const app =
  express();

// =========================
// TRUST PROXY
// REQUIRED FOR CLOUD RUN
// =========================

app.set(
  "trust proxy",
  1
);

// =========================
// RATE LIMITER
// =========================

const apiLimiter =
  rateLimit({

    // 15 MINUTES

    windowMs:
      15 *
      60 *
      1000,

    // LIMIT

    max: 10000,

    standardHeaders: true,

    legacyHeaders: false,

    message: {

      success: false,

      error:
        "Too many requests"
    }
  });

// =========================
// CORS
// =========================

app.use(cors({

  origin: "*",

  methods: [

    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE"
  ],

  allowedHeaders: [

    "Content-Type",
    "Authorization",
    "x-api-key"
  ]
}));

// =========================
// JSON
// =========================

app.use(

  express.json({

    limit: "10mb"
  })
);

// =========================
// API RATE LIMIT
// =========================

app.use(
  "/api",
  apiLimiter
);

// =========================
// HEALTH CHECK
// =========================

app.get("/", (req, res) => {

  return res.json({

    success: true,

    message:
      "CRM API Running",

    environment:
      process.env.NODE_ENV ||
      "development"
  });
});

// =========================
// API ROUTES
// =========================

app.use(
  "/api",
  callsRoutes
);

app.use(
  "/api",
  leadsRoutes
);

app.use(
  "/api",
  callDetailsRoutes
);

app.use(
  "/api",
  addNoteRoute
);

app.use(
  "/api",
  updateLeadRoute
);

app.use(
  "/api",
  followupsRoute
);

// =========================
// 404
// =========================

app.use((req, res) => {

  return res.status(404).json({

    success: false,

    error:
      "Route not found"
  });
});

// =========================
// GLOBAL ERROR HANDLER
// =========================

app.use((err, req, res, next) => {

  console.error(
    "SERVER ERROR",
    err
  );

  return res.status(500).json({

    success: false,

    error:
      "Internal server error"
  });
});

// =========================
// PORT
// =========================

const PORT =
  process.env.PORT || 8080;

// =========================
// SERVER START
// =========================

app.listen(PORT, () => {

  console.log(

    `🚀 CRM API running on ${PORT}`
  );
});