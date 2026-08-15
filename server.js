require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const pool = require("./db/db");

const app = express();

const PORT = process.env.PORT || 5000;


// ==============================
// MIDDLEWARE
// ==============================

app.use(cors());
app.use(express.json());


// ==============================
// TEST ROUTES
// ==============================

// Home route
app.get("/", (req, res) => {
  res.json({
    message: "Movie Ticket Booking Backend is running!"
  });
});


// Hello route
app.get("/hello", (req, res) => {
  res.json({
    message: "Hello! Movie server is working!"
  });
});


// Database test route
app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT NOW()"
    );

    res.json({
      message: "Database connected successfully!",
      time: result.rows[0]
    });

  } catch (error) {

    console.error("DATABASE ERROR:", error);

    res.status(500).json({
      error: "Database connection failed"
    });
  }
});


// ==============================
// AUTHENTICATION
// ==============================


// REGISTER USER
app.post("/api/auth/register", async (req, res) => {
  try {

    const { name, email, password } = req.body;

    // Check fields
    if (!name || !email || !password) {
      return res.status(400).json({
        error: "Name, email and password are required"
      });
    }

    // Check existing user
    const existingUser = await pool.query(
      `
      SELECT id
      FROM users
      WHERE email = $1
      `,
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        error: "User already exists with this email"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(
      password,
      10
    );

    // Insert user
    const result = await pool.query(
      `
      INSERT INTO users
      (name, email, password)
      VALUES ($1, $2, $3)
      RETURNING id, name, email
      `,
      [
        name,
        email,
        hashedPassword
      ]
    );

    res.status(201).json({
      message: "Registration successful",
      user: result.rows[0]
    });

  } catch (error) {

    console.error("REGISTER ERROR:", error);

    res.status(500).json({
      error: "Registration failed"
    });
  }
});


// LOGIN USER
app.post("/api/auth/login", async (req, res) => {
  try {

    const { email, password } = req.body;

    console.log("LOGIN ATTEMPT:", email);

    // Check fields
    if (!email || !password) {
      return res.status(400).json({
        error: "Email and password are required"
      });
    }

    // Find user
    const result = await pool.query(
      `
      SELECT *
      FROM users
      WHERE email = $1
      `,
      [email]
    );

    // User not found
    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Invalid email or password"
      });
    }

    const user = result.rows[0];

    // Compare password
    const validPassword =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!validPassword) {
      return res.status(401).json({
        error: "Invalid email or password"
      });
    }

    // Create JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email
      },
      process.env.JWT_SECRET || "movie_booking_secret",
      {
        expiresIn: "7d"
      }
    );

    // Successful login
    res.json({
      message: "Login successful",

      token: token,

      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {

    console.error("LOGIN ERROR:", error);

    res.status(500).json({
      error: "Login failed"
    });
  }
});


// ==============================
// MOVIES
// ==============================


// Get all movies
app.get("/api/movies", async (req, res) => {
  try {

    const result = await pool.query(
      `
      SELECT *
      FROM movies
      ORDER BY id
      `
    );

    res.json(result.rows);

  } catch (error) {

    console.error("MOVIES ERROR:", error);

    res.status(500).json({
      error: "Failed to fetch movies"
    });
  }
});


// Get single movie
app.get("/api/movies/:id", async (req, res) => {
  try {

    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT *
      FROM movies
      WHERE id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Movie not found"
      });
    }

    res.json(
      result.rows[0]
    );

  } catch (error) {

    console.error("MOVIE ERROR:", error);

    res.status(500).json({
      error: "Failed to fetch movie"
    });
  }
});


// ==============================
// THEATRES
// ==============================


// Get theatres
app.get("/api/theatres", async (req, res) => {
  try {

    const result = await pool.query(
      `
      SELECT *
      FROM theatres
      ORDER BY id
      `
    );

    res.json(
      result.rows
    );

  } catch (error) {

    console.error("THEATRE ERROR:", error);

    res.status(500).json({
      error: "Failed to fetch theatres"
    });
  }
});


// ==============================
// SHOWS
// ==============================


// Get shows for a movie
app.get(
  "/api/shows/movie/:movieId",
  async (req, res) => {
    try {

      const { movieId } =
        req.params;

      const result =
        await pool.query(
          `
          SELECT
            shows.id AS show_id,
            shows.show_date,
            shows.show_time,
            shows.ticket_price,

            theatres.id AS theatre_id,
            theatres.name AS theatre_name,
            theatres.city,

            screens.id AS screen_id,
            screens.name AS screen_name

          FROM shows

          JOIN theatres
            ON shows.theatre_id = theatres.id

          JOIN screens
            ON shows.screen_id = screens.id

          WHERE shows.movie_id = $1

          ORDER BY
            shows.show_date,
            shows.show_time
          `,
          [movieId]
        );

      res.json(
        result.rows
      );

    } catch (error) {

      console.error(
        "SHOW ERROR:",
        error
      );

      res.status(500).json({
        error: "Failed to fetch shows"
      });
    }
  }
);


// ==============================
// SEATS
// ==============================


// Get seats for a show
app.get(
  "/api/shows/:showId/seats",
  async (req, res) => {
    try {

      const { showId } =
        req.params;

      const result =
        await pool.query(
          `
          SELECT
            seats.id,
            seats.seat_number,

            CASE
              WHEN booking_seats.id IS NOT NULL
              THEN true
              ELSE false
            END AS is_booked

          FROM shows

          JOIN screens
            ON shows.screen_id = screens.id

          JOIN seats
            ON seats.screen_id = screens.id

          LEFT JOIN booking_seats
            ON booking_seats.seat_id = seats.id

          LEFT JOIN bookings
            ON bookings.id =
               booking_seats.booking_id
            AND bookings.show_id = shows.id
            AND bookings.booking_status = 'CONFIRMED'

          WHERE shows.id = $1

          ORDER BY seats.id
          `,
          [showId]
        );

      res.json(
        result.rows
      );

    } catch (error) {

      console.error(
        "SEATS ERROR:",
        error
      );

      res.status(500).json({
        error: "Failed to fetch seats"
      });
    }
  }
);


// ==============================
// CREATE BOOKING
// ==============================


app.post(
  "/api/bookings",
  async (req, res) => {

    const client =
      await pool.connect();

    try {

      const {
        user_id,
        show_id,
        seat_ids
      } = req.body;

      // Validation
      if (
        !user_id ||
        !show_id ||
        !seat_ids ||
        seat_ids.length === 0
      ) {
        return res.status(400).json({
          error:
            "user_id, show_id and seat_ids are required"
        });
      }

      // Start transaction
      await client.query(
        "BEGIN"
      );

      // Get show price
      const showResult =
        await client.query(
          `
          SELECT ticket_price
          FROM shows
          WHERE id = $1
          `,
          [show_id]
        );

      if (
        showResult.rows.length === 0
      ) {
        await client.query(
          "ROLLBACK"
        );

        return res.status(404).json({
          error: "Show not found"
        });
      }

      const ticketPrice =
        Number(
          showResult.rows[0]
            .ticket_price
        );

      // Total amount
      const totalAmount =
        ticketPrice *
        seat_ids.length;

      // Create booking code
      const bookingCode =
        "MOV" +
        Date.now()
          .toString()
          .slice(-8) +
        Math.floor(
          Math.random() * 1000
        );

      // Create booking
      const bookingResult =
        await client.query(
          `
          INSERT INTO bookings
          (
            user_id,
            show_id,
            booking_code,
            total_amount,
            booking_status
          )

          VALUES
          (
            $1,
            $2,
            $3,
            $4,
            'CONFIRMED'
          )

          RETURNING *
          `,
          [
            user_id,
            show_id,
            bookingCode,
            totalAmount
          ]
        );

      const booking =
        bookingResult.rows[0];

      // Insert selected seats
      for (
        const seatId of seat_ids
      ) {

        await client.query(
          `
          INSERT INTO booking_seats
          (
            booking_id,
            seat_id
          )

          VALUES ($1, $2)
          `,
          [
            booking.id,
            seatId
          ]
        );
      }

      // Commit transaction
      await client.query(
        "COMMIT"
      );

      res.status(201).json({
        message:
          "Booking successful",
        booking
      });

    } catch (error) {

      await client.query(
        "ROLLBACK"
      );

      console.error(
        "BOOKING ERROR:",
        error
      );

      res.status(500).json({
        error:
          "Booking failed",
        details:
          error.message
      });

    } finally {

      client.release();

    }
  }
);


// ==============================
// GET USER BOOKINGS
// ==============================


app.get(
  "/api/bookings/user/:userId",
  async (req, res) => {

    try {

      const { userId } =
        req.params;

      const result =
        await pool.query(
          `
          SELECT

            bookings.id,
            bookings.booking_code,
            bookings.total_amount,
            bookings.booking_status,
            bookings.created_at,

            movies.title AS movie_title,

            theatres.name AS theatre_name,

            screens.name AS screen_name,

            shows.show_date,
            shows.show_time

          FROM bookings

          JOIN shows
            ON bookings.show_id =
               shows.id

          JOIN movies
            ON shows.movie_id =
               movies.id

          JOIN theatres
            ON shows.theatre_id =
               theatres.id

          JOIN screens
            ON shows.screen_id =
               screens.id

          WHERE bookings.user_id = $1

          ORDER BY
            bookings.created_at DESC
          `,
          [userId]
        );

      res.json(
        result.rows
      );

    } catch (error) {

      console.error(
        "USER BOOKINGS ERROR:",
        error
      );

      res.status(500).json({
        error:
          "Failed to fetch bookings"
      });
    }
  }
);


// ==============================
// START SERVER
// ==============================


app.listen(PORT, () => {

  console.log(
    `MOVIE SERVER RUNNING ON http://localhost:${PORT}`
  );

});