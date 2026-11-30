import bcrypt from "bcryptjs";
import { pool } from "../src/db/database.js";

async function seedUsers() {
  try {
    const accounts = [
      {
        name: "Shop Owner",
        username: "owner",
        password: "Owner@1234",
        role: "owner",
      },
      {
        name: "Shop Staff",
        username: "staff",
        password: "Staff@1234",
        role: "staff",
      },
    ];

    for (const account of accounts) {
      const existing = await pool.query(
        "SELECT id, username, role, active FROM crm_users WHERE LOWER(username) = LOWER($1)",
        [account.username]
      );

      if (existing.rows.length > 0) {
        console.log(
          `Account '${account.username}' (${existing.rows[0].role}) already exists.`
        );
        continue;
      }

      const passwordHash = await bcrypt.hash(account.password, 12);

      await pool.query(
        `INSERT INTO crm_users
         (name, username, password_hash, role, active)
         VALUES ($1, $2, $3, $4, TRUE)`,
        [account.name, account.username, passwordHash, account.role]
      );

      console.log(`Created ${account.role} account: ${account.username}`);
    }
  } catch (error) {
    console.error("User seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedUsers();
