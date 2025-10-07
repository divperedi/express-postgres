import express from "express";
import pg from "pg";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const app = express();
app.use(express.json());
const { Pool } = pg;

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

const playerSchema = z.object({
    id: z.number(),
    name: z
        .string()
        .min(3, { message: "Name is too short!" })
        .max(30, { message: "Name is too long!" }),
    join_date: z.string(),
});

app.get("/players-scores", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT 
                    players.id AS player_id, 
                    players.name, 
                    games.title, 
                    scores.score 
            FROM players 
            LEFT JOIN scores ON players.id = scores.player_id 
            LEFT JOIN games ON scores.game_id = games.id`
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

app.get("/top-players", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT players.id AS player_id,
                    players.name,
                    SUM(scores.score) AS total_score
            FROM players
            INNER JOIN scores ON players.id = scores.player_id
            GROUP BY players.id, players.name
            ORDER BY total_score DESC
            LIMIT 3`
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

app.get("/inactive-players", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT players.name,
                    players.id AS player_id
            FROM players
            LEFT JOIN scores ON players.id = scores.player_id
            WHERE scores.score IS NULL`
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

app.get("/players", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
            FROM players`
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

app.get("/popular-genres", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT COUNT(score),
                    games.genre
            FROM scores
            JOIN games ON games.id = game_id
            GROUP BY genre`
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

app.get("/recent-players", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT players.name,
                    players.id AS player_id,
                    scores.date_played 
            FROM scores
            JOIN players ON scores.player_id = players.id
            WHERE date_played::DATE BETWEEN '2025-09-03'::DATE AND '2025-10-03'::DATE`
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

app.get("/favorite-games", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT COUNT(*) as play_count,
                    players.id AS player_id,
                    players.name,
                    games.id AS game_id,
                    games.title
            FROM players
            JOIN scores ON players.id = scores.player_id
            JOIN games ON scores.game_id = games.id
            GROUP BY players.id, players.name, games.id, games.title`
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

app.post("/players", async (req, res) => {
    const validatedPlayer = playerSchema.safeParse(req.body);
    if (!validatedPlayer.success) {
        return res.status(400).json({ errors: validatedPlayer.error });
    }
    const { id, name, join_date } = validatedPlayer.data;
    try {
        const result = await pool.query(
            "INSERT INTO players (id, name, join_date) VALUES ($1, $2, $3) RETURNING *",
            [id, name, join_date]
        );
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

app.listen(3000, () => {
    console.log("Server is running on port 3000");
});
