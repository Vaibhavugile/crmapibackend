const express = require("express");

const db =
  require("../firebase");

const authMiddleware =
  require("../middleware/auth");

const router =
  express.Router();

// =========================
// SAFE DATE FORMATTER
// =========================

function formatDate(
  value
) {

  if (!value) {
    return null;
  }

  if (
    typeof value.toDate ===
    "function"
  ) {

    return value
      .toDate()
      .toISOString();
  }

  return value;
}

// =========================
// FORMAT NOTES
// =========================

function formatNotes(
  notes
) {

  if (
    !Array.isArray(notes)
  ) {

    return [];
  }

  return notes.map(
    note => ({

      ...note,

      timestamp:
        formatDate(
          note.timestamp
        )
    })
  );
}

router.get(
  "/call-details/:phone",
  authMiddleware,
  async (req, res) => {

    try {

      // =========================
      // TENANT
      // =========================

      const tenantId =
        req.tenantId;

      // =========================
      // PHONE
      // =========================

      let phone =
        req.params.phone;

      if (!phone) {

        return res.status(400).json({

          success: false,

          error:
            "phone required"
        });
      }

      // =========================
      // NORMALIZE PHONE
      // =========================

      phone =
        phone.trim();

      phone =
        phone.replace(/\s/g, "");

      phone =
        phone.replace("+", "");

      phone =
        phone.replace(/-/g, "");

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
      // POSSIBLE PHONE FORMATS
      // =========================

      const possiblePhones = [

        phone,

        `91${phone}`,

        `+91${phone}`,

        `0${phone}`
      ];

      // =========================
      // FIND LEAD
      // =========================

      let leadDoc = null;

      for (const p of possiblePhones) {

        const snap =
          await db
            .collection("tenants")
            .doc(tenantId)
            .collection("leads")
            .where(
              "phoneNumber",
              "==",
              p
            )
            .limit(1)
            .get();

        if (!snap.empty) {

          leadDoc =
            snap.docs[0];

          break;
        }
      }

      // =========================
      // NO LEAD FOUND
      // =========================

      if (!leadDoc) {

        return res.json({

          success: true,

          lead: null,

          calls: []
        });
      }

      // =========================
      // LEAD DATA
      // =========================

      const leadDocId =
        leadDoc.id;

      const data =
        leadDoc.data();

      const lead = {

        id:
          leadDoc.id,

        ...data,

        createdAt:
          formatDate(
            data.createdAt
          ),

        updatedAt:
          formatDate(
            data.updatedAt
          ),

        lastInteraction:
          formatDate(
            data.lastInteraction
          ),

        followupDate:
          formatDate(
            data.followupDate
          ),

        nextFollowUp:
          formatDate(
            data.nextFollowUp
          ),

        eventDate:
          formatDate(
            data.eventDate
          ),

        lastSeen:
          formatDate(
            data.lastSeen
          ),

        notes:
          formatNotes(
            data.notes
          )
      };

      // =========================
      // FETCH CALL HISTORY
      // =========================

      const callsSnap =
        await db
          .collection("tenants")
          .doc(tenantId)
          .collection("leads")
          .doc(leadDocId)
          .collection("calls")
          .orderBy(
            "createdAt",
            "desc"
          )
          .limit(100)
          .get();

      // =========================
      // FORMAT CALLS
      // =========================

      const calls =
        callsSnap.docs.map(doc => {

          const data =
            doc.data();

          return {

            id:
              doc.id,

            ...data,

            createdAt:
              formatDate(
                data.createdAt
              ),

            finalizedAt:
              formatDate(
                data.finalizedAt
              ),

            callLogReconciledAt:
              formatDate(
                data.callLogReconciledAt
              ),

            callLogReconciledTimestamp:
              formatDate(
                data.callLogReconciledTimestamp
              )
          };
        });

      // =========================
      // RESPONSE
      // =========================

      return res.json({

        success: true,

        lead,

        calls
      });

    } catch (e) {

      console.error(
        "call details api error",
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