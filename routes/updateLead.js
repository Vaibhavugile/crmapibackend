const express = require("express");

const db =
  require("../firebase");

const authMiddleware =
  require("../middleware/auth");

const router =
  express.Router();

// =========================
// UPDATE LEAD
// =========================

router.post(
  "/update-lead",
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

        updates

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

      // =========================
      // CLEAN DATA
      // =========================

      const cleanedUpdates = {

        ...updates,

        updatedAt:
          new Date()
      };

      // =========================
      // UPDATE
      // =========================

      await leadRef.update(
        cleanedUpdates
      );

      // =========================
      // RESPONSE
      // =========================

      return res.json({

        success: true,

        message:
          "Lead updated"
      });

    } catch (e) {

      console.error(
        "update lead error",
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