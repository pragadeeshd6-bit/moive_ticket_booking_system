const pool = require("../db/db");

// CREATE MOVIE
const createMovie = async (req, res) => {
    try {
        const {
            title,
            description,
            genre,
            language,
            duration,
            release_date,
            rating,
            poster_url,
            banner_url,
            trailer_url,
            status
        } = req.body;

        if (!title) {
            return res.status(400).json({
                error: "Movie title is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO movies
            (
                title,
                description,
                genre,
                language,
                duration,
                release_date,
                rating,
                poster_url,
                banner_url,
                trailer_url,
                status
            )
            VALUES
            ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING *`,
            [
                title,
                description || null,
                genre || null,
                language || null,
                duration || null,
                release_date || null,
                rating || null,
                poster_url || null,
                banner_url || null,
                trailer_url || null,
                status || "NOW_SHOWING"
            ]
        );

        res.status(201).json({
            message: "Movie created successfully",
            movie: result.rows[0]
        });

    } catch (error) {
        console.error("CREATE MOVIE ERROR:", error.message);

        res.status(500).json({
            error: "Failed to create movie"
        });
    }
};


// GET ALL MOVIES
const getMovies = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM movies ORDER BY created_at DESC"
        );

        res.json(result.rows);

    } catch (error) {
        console.error("GET MOVIES ERROR:", error.message);

        res.status(500).json({
            error: "Failed to fetch movies"
        });
    }
};


// GET MOVIE BY ID
const getMovieById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "SELECT * FROM movies WHERE id = $1",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Movie not found"
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        console.error("GET MOVIE ERROR:", error.message);

        res.status(500).json({
            error: "Failed to fetch movie"
        });
    }
};


// UPDATE MOVIE
const updateMovie = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            title,
            description,
            genre,
            language,
            duration,
            release_date,
            rating,
            poster_url,
            banner_url,
            trailer_url,
            status
        } = req.body;

        const result = await pool.query(
            `UPDATE movies
            SET
                title = COALESCE($1, title),
                description = COALESCE($2, description),
                genre = COALESCE($3, genre),
                language = COALESCE($4, language),
                duration = COALESCE($5, duration),
                release_date = COALESCE($6, release_date),
                rating = COALESCE($7, rating),
                poster_url = COALESCE($8, poster_url),
                banner_url = COALESCE($9, banner_url),
                trailer_url = COALESCE($10, trailer_url),
                status = COALESCE($11, status)
            WHERE id = $12
            RETURNING *`,
            [
                title,
                description,
                genre,
                language,
                duration,
                release_date,
                rating,
                poster_url,
                banner_url,
                trailer_url,
                status,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Movie not found"
            });
        }

        res.json({
            message: "Movie updated successfully",
            movie: result.rows[0]
        });

    } catch (error) {
        console.error("UPDATE MOVIE ERROR:", error.message);

        res.status(500).json({
            error: "Failed to update movie"
        });
    }
};


// DELETE MOVIE
const deleteMovie = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "DELETE FROM movies WHERE id = $1 RETURNING *",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Movie not found"
            });
        }

        res.json({
            message: "Movie deleted successfully",
            movie: result.rows[0]
        });

    } catch (error) {
        console.error("DELETE MOVIE ERROR:", error.message);

        res.status(500).json({
            error: "Failed to delete movie"
        });
    }
};


module.exports = {
    createMovie,
    getMovies,
    getMovieById,
    updateMovie,
    deleteMovie
};