const db = require("../firebase");

async function authMiddleware(
  req,
  res,
  next
) {

  try {

    // =========================
    // GET API KEY
    // =========================

    const apiKey =
      req.headers["x-api-key"];

    // =========================
    // VALIDATE API KEY EXISTS
    // =========================

    if (!apiKey) {

      return res.status(401).json({

        success: false,

        error: "API key missing"
      });
    }

    // =========================
    // FIND BUSINESS
    // =========================

    const snap = await db
      .collection("businesses")
      .where(
        "apiKey",
        "==",
        apiKey
      )
      .limit(1)
      .get();

    // =========================
    // INVALID API KEY
    // =========================

    if (snap.empty) {

      return res.status(401).json({

        success: false,

        error: "Invalid API key"
      });
    }

    // =========================
    // BUSINESS DATA
    // =========================

    const business =
      snap.docs[0].data();

    // =========================
    // ACTIVE CHECK
    // =========================

    if (!business.isActive) {

      return res.status(403).json({

        success: false,

        error: "Business disabled"
      });
    }

    // =========================
    // ATTACH TO REQUEST
    // =========================

    req.business =
      business;

    req.tenantId =
      business.tenantId;

    // CONTINUE
    next();

  } catch (e) {

    console.error(
      "auth middleware error",
      e
    );

    return res.status(500).json({

      success: false,

      error: e.message
    });
  }
}

module.exports =
  authMiddleware;