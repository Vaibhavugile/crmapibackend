const express = require("express");

const db =
  require("../firebase");

const authMiddleware =
  require("../middleware/auth");

const router =
  express.Router();

// =========================
// ADD NOTE
// =========================

router.post(
  "/add-note",
  authMiddleware,
  async (req, res) => {

    try {

      // =========================
      // TENANT
      // =========================

      const tenantId =
        req.tenantId;

      // =========================
      // BODY
      // =========================

      const {

        phoneNumber,

        note

      } = req.body;

      // =========================
      // VALIDATION
      // =========================

      if (!phoneNumber) {

        return res.status(400).json({

          success: false,

          error:
            "phoneNumber required"
        });
      }

      if (!note) {

        return res.status(400).json({

          success: false,

          error:
            "note required"
        });
      }

      // =========================
      // FIND LEAD
      // =========================

      const snap =
        await db
          .collection("tenants")
          .doc(tenantId)
          .collection("leads")
          .where(
            "phoneNumber",
            "==",
            phoneNumber
          )
          .limit(1)
          .get();

      // =========================
      // NOT FOUND
      // =========================

      if (snap.empty) {

        return res.status(404).json({

          success: false,

          error:
            "Lead not found"
        });
      }

      // =========================
      // DOC
      // =========================

      const leadDoc =
        snap.docs[0];

      const leadRef =
        leadDoc.ref;

      const data =
        leadDoc.data();

      // =========================
      // EXISTING NOTES
      // =========================

      const existingNotes =
        Array.isArray(
          data.notes
        )
          ? data.notes
          : [];

      // =========================
      // NEW NOTE
      // =========================

      const newNote = {

        text: note,

        createdAt:
          new Date(),

        createdBy:
          req.business?.name ||
          "API"
      };

      // =========================
      // UPDATE
      // =========================

      await leadRef.update({

        notes: [

          newNote,

          ...existingNotes
        ],

        updatedAt:
          new Date(),

        lastInteraction:
          new Date()
      });

      // =========================
      // RESPONSE
      // =========================

      return res.json({

        success: true,

        message:
          "Note added"
      });

    } catch (e) {

      console.error(
        "add note error",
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