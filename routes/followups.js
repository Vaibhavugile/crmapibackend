const express =
  require("express");

const admin =
  require("firebase-admin");

const db =
  require("../firebase");

const authMiddleware =
  require("../middleware/auth");

const logApiUsage =
  require("../services/apiLogger");

const router =
  express.Router();

// =========================
// FOLLOWUPS API
// =========================

router.get(
  "/followups",
  authMiddleware,
  async (req, res) => {

    try {

      // =========================
      // TENANT
      // =========================

      const tenantId =
        req.tenantId;

      // =========================
      // API LOG
      // =========================

      await logApiUsage({

        businessName:
          req.business.name,

        tenantId,

        endpoint:
          "/followups",

        method:
          "GET"
      });

      // =========================
      // TYPE
      // =========================

      const type =
        req.query.type || "today";

      // =========================
      // DATE HELPERS
      // =========================

      const now =
        new Date();

      const start =
        new Date(now);

      start.setHours(
        0,
        0,
        0,
        0
      );

      const end =
        new Date(now);

      end.setHours(
        23,
        59,
        59,
        999
      );

      // =========================
      // RANGE
      // =========================

      let fromDate =
        null;

      let toDate =
        null;

      // TODAY

      if (
        type === "today"
      ) {

        fromDate = start;

        toDate = end;
      }

      // TOMORROW

      if (
        type === "tomorrow"
      ) {

        fromDate =
          new Date(start);

        fromDate.setDate(
          fromDate.getDate() + 1
        );

        toDate =
          new Date(end);

        toDate.setDate(
          toDate.getDate() + 1
        );
      }

      // WEEK

      if (
        type === "week"
      ) {

        fromDate = start;

        toDate =
          new Date(end);

        toDate.setDate(
          toDate.getDate() + 7
        );
      }

      // =========================
      // QUERY
      // =========================

      let query =
        db
          .collection("tenants")
          .doc(tenantId)
          .collection("leads");

      // =========================
      // OVERDUE
      // =========================

      if (
        type === "overdue"
      ) {

        query =
          query
            .where(
              "nextFollowUp",
              "<",
              admin.firestore.Timestamp.fromDate(
                start
              )
            )
            .orderBy(
              "nextFollowUp",
              "asc"
            );
      }

      // =========================
      // DATE RANGE
      // =========================

      else {

        query =
          query
            .where(
              "nextFollowUp",
              ">=",
              admin.firestore.Timestamp.fromDate(
                fromDate
              )
            )
            .where(
              "nextFollowUp",
              "<=",
              admin.firestore.Timestamp.fromDate(
                toDate
              )
            )
            .orderBy(
              "nextFollowUp",
              "asc"
            );
      }

      // =========================
      // FETCH
      // =========================

      const snap =
        await query.get();

      // =========================
      // FORMAT
      // =========================

      const leads =
        snap.docs.map(doc => {

          const data =
            doc.data();

          return {

            id:
              doc.id,

            ...data,

            createdAt:
              data.createdAt
                ? (
                    typeof data.createdAt.toDate === "function"
                      ? data.createdAt
                          .toDate()
                          .toISOString()
                      : data.createdAt
                  )
                : null,

            updatedAt:
              data.updatedAt
                ? (
                    typeof data.updatedAt.toDate === "function"
                      ? data.updatedAt
                          .toDate()
                          .toISOString()
                      : data.updatedAt
                  )
                : null,

            lastInteraction:
              data.lastInteraction
                ? (
                    typeof data.lastInteraction.toDate === "function"
                      ? data.lastInteraction
                          .toDate()
                          .toISOString()
                      : data.lastInteraction
                  )
                : null,

           nextFollowUp:
  data.nextFollowUp
    ? (

        // FIRESTORE TIMESTAMP

        typeof data.nextFollowUp.toDate ===
        "function"

          ? data.nextFollowUp
              .toDate()
              .getTime()

          // ALREADY NUMBER

          : data.nextFollowUp
      )

    : null
          };
        });

      // =========================
      // RESPONSE
      // =========================

      return res.json({

        success: true,

        business:
          req.business.name,

        tenantId,

        type,

        count:
          leads.length,

        leads
      });

    } catch (e) {

      console.error(
        "followups api error",
        e
      );

      return res.status(500).json({

        success: false,

        error:
          e.message
      });
    }
  }
);

module.exports =
  router;