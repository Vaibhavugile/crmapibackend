const admin =
  require("firebase-admin");

const serviceAccount =
  require("../serviceAccountKey.json");

admin.initializeApp({

  credential:
    admin.credential.cert(
      serviceAccount
    )
});

const db =
  admin.firestore();

const TENANT_ID =
  "DORNEW";

const BATCH_SIZE =
  500;

async function migrate() {

  try {

    console.log(
      `🚀 Starting migration for ${TENANT_ID}`
    );

    const leadsSnap =
      await db
        .collection("tenants")
        .doc(TENANT_ID)
        .collection("leads")
        .get();

    const docs =
      leadsSnap.docs;

    console.log(
      `📄 Found ${docs.length} leads`
    );

    if (
      docs.length === 0
    ) {

      console.log(
        "✅ No leads found"
      );

      process.exit(0);
    }

    const batchPromises =
      [];

    for (
      let i = 0;
      i < docs.length;
      i += BATCH_SIZE
    ) {

      const chunk =
        docs.slice(
          i,
          i + BATCH_SIZE
        );

      const batch =
        db.batch();

      chunk.forEach(
        (leadDoc) => {

          batch.set(

            leadDoc.ref,

            {

              isWhatsappSent:
                true,

              whatsappSentAt:
                admin.firestore
                  .FieldValue
                  .serverTimestamp()
            },

            {
              merge: true
            }
          );
        }
      );

      batchPromises.push(
        batch.commit()
      );

      console.log(

        `📦 Prepared batch ${
          Math.floor(
            i /
            BATCH_SIZE
          ) + 1
        } (${chunk.length} leads)`
      );
    }

    console.log(
      `⚡ Running ${
        batchPromises.length
      } batches in parallel`
    );

    await Promise.all(
      batchPromises
    );

    console.log(
      `✅ SUCCESS`
    );

    console.log(
      `🎉 Updated ${docs.length} leads`
    );

    process.exit(0);

  } catch (error) {

    console.error(
      "❌ Migration Failed"
    );

    console.error(
      error
    );

    process.exit(1);
  }
}

migrate();