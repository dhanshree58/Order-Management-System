import bcrypt from "bcryptjs";
import { pool } from "../src/db/database.js";

async function createOwner() {
  try {
    const existing = await pool.query(
      "SELECT id FROM crm_users WHERE role = 'owner'"
    );

    if (existing.rows.length > 0) {
      console.log("An Owner account already exists.");
      return;
    }

    const name = "Shop Owner";
    const username = "owner";
    const password = "Owner@1234";

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO crm_users
       (name, username, password_hash, role, active)
       VALUES ($1, $2, $3, 'owner', TRUE)`,
      [name, username, passwordHash]
    );

    console.log("Owner account created.");
    console.log("Username:", username);
  } catch (error) {
    console.error("Owner creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

createOwner();
