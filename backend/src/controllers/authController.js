import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db/database.js";

// LOGIN — PUBLIC
export async function login(req, res, next) {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required",
      });
    }

    const result = await pool.query(
      `SELECT id, name, username, password_hash, role, active
       FROM crm_users
       WHERE LOWER(username) = LOWER($1)`,
      [username.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    const user = result.rows[0];

    if (!user.active) {
      return res.status(403).json({
        success: false,
        message: "This account has been deactivated",
      });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "8h",
      }
    );

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
}

// CURRENT USER — AUTHENTICATED
export async function getMe(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT id, name, username, role, active, created_at
       FROM crm_users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const user = result.rows[0];

    if (!user.active) {
      return res.status(403).json({
        success: false,
        message: "This account has been deactivated",
      });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        active: user.active,
      },
    });
  } catch (error) {
    next(error);
  }
}

// CREATE STAFF — OWNER ONLY
export async function createStaff(req, res, next) {
  try {
    const { name, username, password } = req.body || {};

    if (!name?.trim() || !username?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, username and password are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const normalizedUsername = username.trim().toLowerCase();

    const existing = await pool.query(
      "SELECT id FROM crm_users WHERE LOWER(username) = LOWER($1)",
      [normalizedUsername]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Username already exists",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO crm_users
         (name, username, password_hash, role, active)
       VALUES ($1, $2, $3, 'staff', TRUE)
       RETURNING id, name, username, role, active, created_at`,
      [name.trim(), normalizedUsername, passwordHash]
    );

    res.status(201).json({
      success: true,
      message: "Staff account created",
      user: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

// LIST USERS — OWNER ONLY
export async function getUsers(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT id, name, username, role, active, created_at
       FROM crm_users
       ORDER BY id DESC`
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
}

// DEACTIVATE STAFF — OWNER ONLY
export async function deactivateStaff(req, res, next) {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const result = await pool.query(
      `UPDATE crm_users
       SET active = FALSE, updated_at = NOW()
       WHERE id = $1 AND role = 'staff'
       RETURNING id, name, username, role, active`,
      [userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Staff user not found",
      });
    }

    res.json({
      success: true,
      message: "Staff account deactivated",
      user: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

// ACTIVATE STAFF — OWNER ONLY
export async function activateStaff(req, res, next) {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const result = await pool.query(
      `UPDATE crm_users
       SET active = TRUE, updated_at = NOW()
       WHERE id = $1 AND role = 'staff'
       RETURNING id, name, username, role, active`,
      [userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Staff user not found",
      });
    }

    res.json({
      success: true,
      message: "Staff account activated",
      user: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}
