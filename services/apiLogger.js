const db = require("../firebase");

async function logApiUsage({

  businessName,

  tenantId,

  endpoint,

  method

}) {

  try {

    await db
      .collection("request_logs")
      .add({

        businessName,

        tenantId,

        endpoint,

        method,

        createdAt:
          new Date()
      });

  } catch (e) {

    console.error(
      "api logger error",
      e
    );
  }
}

module.exports =
  logApiUsage;