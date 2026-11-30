import { pool } from "../db/database.js";

// ======================================================
// DASHBOARD
// GET /api/dashboard
// ======================================================
async function timedQuery(name, query) {
  const start = Date.now();

  try {
    return await pool.query(query);
  } finally {
    console.log(`[Dashboard SQL] ${name}: ${Date.now() - start}ms`);
  }
}
export async function getDashboard(req, res, next) {
  try {
    // -----------------------------
    // Total sales
    // -----------------------------
const [
  salesResult,
  ordersResult,
  customersResult,
  pendingResult,
  salesChartResult,
  statusChartResult,
  recentOrdersResult,
  lowStockResult
] = await Promise.all([
  timedQuery("Total Sales",`
    SELECT COALESCE(SUM(total), 0) AS total_sales
    FROM orders
    WHERE status <> 'CANCELLED'
  `),

  timedQuery("Total Orders",`
    SELECT COUNT(*)::int AS total_orders
    FROM orders
    WHERE status <> 'CANCELLED'
  `),

  timedQuery("Total Customers",`
    SELECT COUNT(*)::int AS total_customers
    FROM customers
  `),

  timedQuery("Pending Orders",`
    SELECT COUNT(*)::int AS pending_orders
    FROM orders
    WHERE status IN ('PENDING', 'PROCESSING')
  `),

  timedQuery("Sales Chart",`
    SELECT
      TO_CHAR(day, 'DD Mon') AS date,
      COALESCE(SUM(o.total), 0) AS sales
    FROM generate_series(
      CURRENT_DATE - INTERVAL '6 days',
      CURRENT_DATE,
      INTERVAL '1 day'
    ) AS day
    LEFT JOIN orders o
      ON DATE(o.created_at) = day::date
      AND o.status <> 'CANCELLED'
    GROUP BY day
    ORDER BY day
  `),

  timedQuery("Status Chart",`
    SELECT
      status AS name,
      COUNT(*)::int AS value
    FROM orders
    GROUP BY status
    ORDER BY value DESC
  `),

  timedQuery("Recent Orders",`
    SELECT
      o.id,
      o.order_number,
      c.name AS customer_name,
      o.total,
      o.status,
      o.created_at
    FROM orders o
    LEFT JOIN customers c ON c.id = o.customer_id
    ORDER BY o.created_at DESC
    LIMIT 5
  `),

  timedQuery("lowstock",`
    SELECT
      id,
      name,
      sku,
      stock,
      low_stock_limit
    FROM products
    WHERE stock <= low_stock_limit
    ORDER BY stock ASC, name ASC
    LIMIT 10
  `)
]);
   

    // -----------------------------
    // Send dashboard response
    // -----------------------------

    res.json({
      totalSales: Number(salesResult.rows[0].total_sales),
      totalOrders: Number(ordersResult.rows[0].total_orders),
      totalCustomers: Number(customersResult.rows[0].total_customers),
      pendingOrders: Number(pendingResult.rows[0].pending_orders),

      salesChart: salesChartResult.rows.map((row) => ({
        date: row.date,
        sales: Number(row.sales)
      })),

      statusChart: statusChartResult.rows.map((row) => ({
        name: row.name,
        value: Number(row.value)
      })),

      recentOrders: recentOrdersResult.rows.map((row) => ({
        ...row,
        total: Number(row.total)
      })),

      lowStock: lowStockResult.rows.map((row) => ({
        ...row,
        stock: Number(row.stock),
        low_stock_limit: Number(row.low_stock_limit)
      }))
    });

  } catch (error) {
    next(error);
  }
}


// ======================================================
// REPORTS
// GET /api/dashboard/reports
// ======================================================

export async function getReports(req, res, next) {
  try {
    // -----------------------------
    // Summary
    // -----------------------------

    const summaryResult = await pool.query(`
      SELECT
        COALESCE(
          SUM(
            CASE
              WHEN status <> 'CANCELLED'
              THEN total
              ELSE 0
            END
          ),
          0
        ) AS total_sales,

        COUNT(
          CASE
            WHEN status <> 'CANCELLED'
            THEN 1
          END
        )::int AS total_orders

      FROM orders
    `);

    // -----------------------------
    // Total customers
    // -----------------------------

    const customersResult = await pool.query(`
      SELECT COUNT(*)::int AS total_customers
      FROM customers
    `);

    // -----------------------------
    // Average order value
    // -----------------------------

    const averageResult = await pool.query(`
      SELECT
        COALESCE(
          AVG(total)
          FILTER (WHERE status <> 'CANCELLED'),
          0
        ) AS average_order_value
      FROM orders
    `);

    // -----------------------------
    // Sales trend - last 30 days
    // -----------------------------

    const salesResult = await pool.query(`
      SELECT
        TO_CHAR(day, 'DD Mon') AS date,
        COALESCE(SUM(o.total), 0) AS sales
      FROM generate_series(
        CURRENT_DATE - INTERVAL '29 days',
        CURRENT_DATE,
        INTERVAL '1 day'
      ) AS day

      LEFT JOIN orders o
        ON DATE(o.created_at) = day::date
        AND o.status <> 'CANCELLED'

      GROUP BY day
      ORDER BY day
    `);

    // -----------------------------
    // Product performance
    // -----------------------------

    const productResult = await pool.query(`
      SELECT
        p.id,
        p.name,
        p.sku,
        COALESCE(
          SUM(
            CASE
              WHEN o.id IS NOT NULL THEN oi.quantity
              ELSE 0
            END
          ),
          0
        )::int AS quantity,
        COALESCE(
          SUM(
            CASE
              WHEN o.id IS NOT NULL THEN oi.total
              ELSE 0
            END
          ),
          0
        ) AS sales

      FROM products p

      LEFT JOIN order_items oi
        ON oi.product_id = p.id

      LEFT JOIN orders o
        ON o.id = oi.order_id
        AND o.status <> 'CANCELLED'

      GROUP BY
        p.id,
        p.name,
        p.sku

      ORDER BY sales DESC
      LIMIT 10
    `);

    // -----------------------------
    // Payment breakdown
    // -----------------------------

    const paymentResult = await pool.query(`
      SELECT
        payment_method AS name,
        COUNT(*)::int AS value
      FROM orders
      WHERE status <> 'CANCELLED'
      GROUP BY payment_method
      ORDER BY value DESC
    `);

    // -----------------------------
    // Order status
    // -----------------------------

    const statusResult = await pool.query(`
      SELECT
        status AS name,
        COUNT(*)::int AS value
      FROM orders
      GROUP BY status
      ORDER BY value DESC
    `);

    // -----------------------------
    // Response
    // -----------------------------

    res.json({
      totalSales: Number(summaryResult.rows[0].total_sales),

      totalOrders: Number(summaryResult.rows[0].total_orders),

      totalCustomers:
        Number(customersResult.rows[0].total_customers),

      averageOrderValue:
        Number(averageResult.rows[0].average_order_value),

      salesChart: salesResult.rows.map((row) => ({
        date: row.date,
        sales: Number(row.sales)
      })),

      productSales: productResult.rows.map((row) => ({
        id: row.id,
        name: row.name,
        sku: row.sku,
        quantity: Number(row.quantity),
        sales: Number(row.sales)
      })),

      paymentChart: paymentResult.rows,

      statusChart: statusResult.rows
    });

  } catch (error) {
    next(error);
  }
}

// ======================================================
// STAFF DASHBOARD
// GET /api/dashboard/staff
// ======================================================

export async function getStaffDashboard(req, res, next) {
  try {
    const [
      countsResult,
      customersResult,
      deliveriesCountResult,
      recentOrdersResult,
      activeDeliveriesResult,
      lowStockResult
    ] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_orders,
          COUNT(*) FILTER (WHERE status = 'PROCESSING')::int AS processing_orders,
          COUNT(*) FILTER (WHERE status <> 'CANCELLED')::int AS total_orders
        FROM orders
      `),

      pool.query(`
        SELECT COUNT(*)::int AS total_customers
        FROM customers
      `),

      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE status IN ('ASSIGNED', 'OUT_FOR_DELIVERY'))::int AS active_deliveries,
          COUNT(*) FILTER (WHERE status = 'DELIVERED')::int AS completed_deliveries
        FROM deliveries
      `),

      pool.query(`
        SELECT
          o.id,
          o.order_number,
          c.name AS customer_name,
          c.phone AS customer_phone,
          o.status,
          o.payment_status,
          o.payment_method,
          o.total,
          o.created_at
        FROM orders o
        LEFT JOIN customers c ON c.id = o.customer_id
        ORDER BY o.created_at DESC
        LIMIT 8
      `),

      pool.query(`
        SELECT
          d.id,
          d.order_id,
          o.order_number,
          c.name AS customer_name,
          d.delivery_person,
          d.phone AS delivery_phone,
          d.address,
          d.status,
          d.created_at
        FROM deliveries d
        INNER JOIN orders o ON o.id = d.order_id
        LEFT JOIN customers c ON c.id = o.customer_id
        WHERE d.status IN ('ASSIGNED', 'OUT_FOR_DELIVERY')
        ORDER BY d.created_at DESC
        LIMIT 8
      `),

      pool.query(`
        SELECT
          id,
          name,
          sku,
          stock,
          low_stock_limit
        FROM products
        WHERE stock <= low_stock_limit
        ORDER BY stock ASC, name ASC
        LIMIT 8
      `)
    ]);

    res.json({
      pendingOrders: Number(countsResult.rows[0].pending_orders),
      processingOrders: Number(countsResult.rows[0].processing_orders),
      totalOrders: Number(countsResult.rows[0].total_orders),
      totalCustomers: Number(customersResult.rows[0].total_customers),
      activeDeliveries: Number(deliveriesCountResult.rows[0].active_deliveries),
      completedDeliveries: Number(deliveriesCountResult.rows[0].completed_deliveries),
      recentOrders: recentOrdersResult.rows.map((row) => ({
        ...row,
        total: Number(row.total)
      })),
      activeDeliveryList: activeDeliveriesResult.rows,
      lowStock: lowStockResult.rows.map((row) => ({
        ...row,
        stock: Number(row.stock),
        low_stock_limit: Number(row.low_stock_limit)
      }))
    });
  } catch (error) {
    next(error);
  }
}