const express = require("express");

const db = require("../firebase");

const authMiddleware =
  require("../middleware/auth");

const logApiUsage =
  require("../services/apiLogger");

const router = express.Router();

router.get(
  "/leads",
  authMiddleware,
  async (req, res) => {

    try {

      // =========================
      // TENANT FROM API KEY
      // =========================

      const tenantId =
        req.tenantId;

      // =========================
      // API USAGE LOG
      // =========================

      await logApiUsage({

        businessName:
          req.business.name,

        tenantId,

        endpoint:
          "/leads",

        method:
          "GET"
      });

      // =========================
      // QUERY PARAMS
      // =========================

      const limit = parseInt(
        req.query.limit || "50"
      );

      const cursor =
        req.query.cursor || null;

      let search =
        req.query.search || "";

      // =========================
      // NORMALIZE SEARCH
      // =========================

      search =
        search.trim();

      search =
        search.replace(/\s/g, "");

      search =
        search.replace("+", "");

      search =
        search.replace(/-/g, "");

      if (
        search.startsWith("91") &&
        search.length === 12
      ) {

        search =
          search.substring(2);
      }

      if (
        search.startsWith("0")
      ) {

        search =
          search.substring(1);
      }

      // =========================
      // BASE COLLECTION
      // =========================

      let query = db
        .collection("tenants")
        .doc(tenantId)
        .collection("leads");

      // =========================
      // SEARCH MODE
      // =========================

      if (search) {

        query = query
          .where(
            "phoneNumber",
            ">=",
            search
          )
          .where(
            "phoneNumber",
            "<=",
            search + "\uf8ff"
          )
          .orderBy(
            "phoneNumber"
          )
          .limit(limit);

        // =========================
        // CURSOR PAGINATION
        // =========================

        if (cursor) {

          query =
            query.startAfter(
              cursor
            );
        }

      } else {

        // =========================
        // NORMAL MODE
        // =========================

        query = query
          .orderBy(
            "lastInteraction",
            "desc"
          )
          .limit(limit);

        // =========================
        // CURSOR PAGINATION
        // =========================

        if (cursor) {

          const cursorDate =
            new Date(cursor);

          query =
            query.startAfter(
              cursorDate
            );
        }
      }

      // =========================
      // FETCH LEADS
      // =========================

      const snap =
        await query.get();

      // =========================
      // FORMAT RESPONSE
      // =========================

      const leads =
        snap.docs.map(doc => {

          const data =
            doc.data();

          // =========================
          // PHONE NORMALIZATION
          // =========================

          let normalizedPhone =
            data.phoneNumber?.trim() || "";

          normalizedPhone =
            normalizedPhone.replace(
              /\s/g,
              ""
            );

          normalizedPhone =
            normalizedPhone.replace(
              "+",
              ""
            );

          normalizedPhone =
            normalizedPhone.replace(
              /-/g,
              ""
            );

          if (
            normalizedPhone.startsWith("91") &&
            normalizedPhone.length === 12
          ) {

            normalizedPhone =
              normalizedPhone.substring(2);
          }

          if (
            normalizedPhone.startsWith("0")
          ) {

            normalizedPhone =
              normalizedPhone.substring(1);
          }

          return {

            id: doc.id,

            ...data,

            normalizedPhone,

            // =========================
            // SAFE DATE CONVERSIONS
            // =========================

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

            followupDate:
              data.followupDate
                ? (
                    typeof data.followupDate.toDate === "function"
                      ? data.followupDate
                          .toDate()
                          .toISOString()
                      : data.followupDate
                  )
                : null
          };
        });

      // =========================
      // NEXT CURSOR
      // =========================

      let nextCursor = null;

      if (leads.length > 0) {

        const lastLead =
          leads[
            leads.length - 1
          ];

        if (search) {

          nextCursor =
            lastLead.phoneNumber;

        } else {

          nextCursor =
            lastLead.lastInteraction;
        }
      }

      // =========================
      // RESPONSE
      // =========================

      return res.json({

        success: true,

        business:
          req.business.name,

        tenantId,

        count:
          leads.length,

        nextCursor,

        leads
      });

    } catch (e) {

      console.error(
        "leads api error",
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

module.exports = router;