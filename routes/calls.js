const express = require("express");

const admin =
  require("firebase-admin");

const crypto =
  require("crypto");

const db =
  require("../firebase");

const authMiddleware =
  require("../middleware/auth");

const logApiUsage =
  require("../services/apiLogger");

const router =
  express.Router();

router.get(
  "/recent-calls",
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
          "/recent-calls",

        method:
          "GET"
      });

      // =========================
      // DAYS FILTER
      // =========================

      const days =
        parseInt(
          req.query.days || "2"
        );

      // =========================
      // DATE RANGE
      // =========================

      const now =
        new Date();

      const fromDate =
        new Date(

          now.getTime() -

          days *
          24 *
          60 *
          60 *
          1000
        );

      const fromTs =
        admin.firestore.Timestamp.fromDate(
          fromDate
        );

      const toTs =
        admin.firestore.Timestamp.fromDate(
          now
        );

      // =========================
      // FETCH ALL CALLS
      // =========================

      const callsSnap =
        await db
          .collectionGroup("calls")
          .where(
            "tenantId",
            "==",
            tenantId
          )
          .where(
            "createdAt",
            ">=",
            fromTs
          )
          .where(
            "createdAt",
            "<=",
            toTs
          )
          .orderBy(
            "createdAt",
            "desc"
          )
          .get();

      // =========================
      // UNIQUE BY PHONE
      // =========================

      const latestByPhone =
        {};

      // =========================
      // PROCESS
      // =========================

      for (
        const doc of callsSnap.docs
      ) {

        const data =
          doc.data();

        let phone =
          data.phoneNumber?.trim();

        if (!phone) {
          continue;
        }

        // =========================
        // NORMALIZE
        // =========================

        phone =
          phone.replace(
            /\s/g,
            ""
          );

        phone =
          phone.replace(
            "+",
            ""
          );

        phone =
          phone.replace(
            /-/g,
            ""
          );

        if (
          phone.startsWith("91") &&
          phone.length === 12
        ) {

          phone =
            phone.substring(2);
        }

        if (
          phone.startsWith("0")
        ) {

          phone =
            phone.substring(1);
        }

        // =========================
        // KEEP LATEST ONLY
        // =========================

        if (
          !latestByPhone[phone]
        ) {

          latestByPhone[
            phone
          ] = {

            id:
              doc.id,

            ...data,

            normalizedPhone:
              phone,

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

            finalizedAt:
              data.finalizedAt
                ? (
                    typeof data.finalizedAt.toDate === "function"
                      ? data.finalizedAt
                          .toDate()
                          .toISOString()
                      : data.finalizedAt
                  )
                : null
          };
        }
      }

      // =========================
      // CALLS ARRAY
      // =========================

      const calls =
        Object.values(
          latestByPhone
        );

      // =========================
      // ENRICH LEADS
      // =========================

      const enrichedCalls =
        await Promise.all(

          calls.map(
            async (call) => {

              try {

                // =========================
                // HASH
                // =========================

                const hash =
                  crypto
                    .createHash("md5")
                    .update(
                      call.normalizedPhone
                    )
                    .digest("hex")
                    .substring(0, 12);

                // =========================
                // DOC ID
                // =========================

                const leadDocId =
                  `phone_${hash}`;

                // =========================
                // FETCH LEAD
                // =========================

                const leadDoc =
                  await db
                    .collection("tenants")
                    .doc(tenantId)
                    .collection("leads")
                    .doc(leadDocId)
                    .get();

                // =========================
                // FOUND
                // =========================

                if (
                  leadDoc.exists
                ) {

                  const lead =
                    leadDoc.data();

                  return {

                    ...call,

                    leadId:
                      leadDoc.id,

                    leadName:
                      lead.name || null,

                    leadStatus:
                      lead.status || null,

                    leadSource:
                      lead.source || null,

                    leadFollowup:
                      lead.followupDate
                        ? (
                            typeof lead.followupDate.toDate === "function"
                              ? lead.followupDate
                                  .toDate()
                                  .toISOString()
                              : lead.followupDate
                          )
                        : null
                  };
                }

                // =========================
                // NO LEAD
                // =========================

                return {

                  ...call,

                  leadId: null,

                  leadName: null,

                  leadStatus: null,

                  leadSource: null,

                  leadFollowup: null
                };

              } catch (e) {

                console.error(
                  "lead fetch error",
                  e
                );

                return {

                  ...call,

                  leadId: null,

                  leadName: null,

                  leadStatus: null,

                  leadSource: null,

                  leadFollowup: null
                };
              }
            }
          )
        );

      // =========================
      // RESPONSE
      // =========================

      return res.json({

        success: true,

        business:
          req.business.name,

        tenantId,

        days,

        count:
          enrichedCalls.length,

        calls:
          enrichedCalls
      });

    } catch (e) {

      console.error(
        "recent-calls api error",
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