import express from "express";
import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";
import Database from "better-sqlite3";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database Setup: Support Supabase SDK or Local SQLite
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase: any;
let sqliteDb: any;
let isSupabase = false;

if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  console.log("Using Supabase SDK");
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  isSupabase = true;
} else {
  console.log("Using local SQLite database");
  const dbPath = process.env.DATABASE_PATH || "blindagem.db";
  const dbDir = path.dirname(dbPath);
  if (dbDir !== "." && !fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  sqliteDb = new Database(dbPath);
  
  // Initialize SQLite Schema
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT UNIQUE,
      password TEXT,
      gender TEXT,
      loveLanguage TEXT,
      secondaryLoveLanguage TEXT,
      coupleId TEXT,
      completedTasks TEXT DEFAULT '[]',
      relationshipNotes TEXT DEFAULT '',
      mood TEXT DEFAULT '',
      energy INTEGER DEFAULT 3,
      cyclePhase TEXT DEFAULT '',
      loveCoins INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS connection_quiz_results (
      coupleId TEXT,
      userId TEXT,
      scores TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (coupleId, userId)
    );
    CREATE TABLE IF NOT EXISTS couples (
      id TEXT PRIMARY KEY,
      relationshipContext TEXT DEFAULT '',
      isMeeknessModeActive INTEGER DEFAULT 0,
      meeknessModeStarterId TEXT
    );
    CREATE TABLE IF NOT EXISTS daily_missions (
      coupleId TEXT,
      date TEXT,
      missions TEXT,
      PRIMARY KEY (coupleId, date)
    );
    CREATE TABLE IF NOT EXISTS gratitude_notes (
      id TEXT PRIMARY KEY,
      coupleId TEXT,
      userId TEXT,
      content TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS spiritual_checkins (
      coupleId TEXT,
      date TEXT,
      verse TEXT,
      reflection TEXT,
      question TEXT,
      answers TEXT DEFAULT '{}',
      PRIMARY KEY (coupleId, date)
    );
    CREATE TABLE IF NOT EXISTS redeemed_rewards (
      id TEXT PRIMARY KEY,
      coupleId TEXT,
      userId TEXT,
      rewardId TEXT,
      title TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'pending'
    );
  `);
  
  // SQLite Migrations
  try { sqliteDb.exec("ALTER TABLE users ADD COLUMN completedTasks TEXT DEFAULT '[]'"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE users ADD COLUMN relationshipNotes TEXT DEFAULT ''"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE users ADD COLUMN mood TEXT DEFAULT ''"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE users ADD COLUMN energy INTEGER DEFAULT 3"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE users ADD COLUMN cyclePhase TEXT DEFAULT ''"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE users ADD COLUMN secondaryLoveLanguage TEXT"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE users ADD COLUMN loveCoins INTEGER DEFAULT 0"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE couples ADD COLUMN isMeeknessModeActive INTEGER DEFAULT 0"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE couples ADD COLUMN meeknessModeStarterId TEXT"); } catch (e) {}
  try { sqliteDb.exec("ALTER TABLE couples ADD COLUMN relationshipContext TEXT DEFAULT ''"); } catch (e) {}
}

async function startServer() {
  const app = express();
  app.use(express.json());
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  const PORT = process.env.PORT || 3000;

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", supabase: isSupabase });
  });

  // Auth Endpoints
  app.post("/api/signup", async (req, res) => {
    const { name, email, password, gender } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();
    if (!name || !normalizedEmail || !password || !gender) {
      return res.status(400).json({ error: "Todos os campos são obrigatórios" });
    }

    const id = Math.random().toString(36).substr(2, 9);
    try {
      if (isSupabase) {
        const { error } = await supabase.from('users').insert([{ id, name, email: normalizedEmail, password, gender }]);
        if (error) throw error;
      } else {
        sqliteDb.prepare("INSERT INTO users (id, name, email, password, gender) VALUES (?, ?, ?, ?, ?)")
          .run(id, name, normalizedEmail, password, gender);
      }
      res.json({ user: { id, name, email: normalizedEmail, gender, completedTasks: [], relationshipNotes: '', mood: '', energy: 3, cyclePhase: '' }, token: "mock-token" });
    } catch (e: any) {
      console.error("Signup error:", e);
      res.status(400).json({ error: "Erro ao criar conta. Verifique se o e-mail já existe." });
    }
  });

  app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();
    if (!normalizedEmail || !password) return res.status(400).json({ error: "E-mail e senha são obrigatórios" });

    try {
      let user;
      if (isSupabase) {
        const { data, error } = await supabase.from('users').select('*').ilike('email', normalizedEmail).eq('password', password).single();
        if (error) throw error;
        user = data;
      } else {
        user = sqliteDb.prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?) AND password = ?").get(normalizedEmail, password);
      }

      if (user) {
        res.json({ 
          user: { 
            ...user,
            completedTasks: typeof user.completedTasks === 'string' ? JSON.parse(user.completedTasks || '[]') : (user.completedTasks || [])
          }, 
          coupleId: user.coupleId, 
          token: "mock-token" 
        });
      } else {
        res.status(401).json({ error: "E-mail ou senha incorretos" });
      }
    } catch (e) {
      console.error("Login error:", e);
      res.status(500).json({ error: "Erro interno ao fazer login" });
    }
  });

  app.post("/api/couple/create", async (req, res) => {
    const { userId } = req.body;
    const coupleId = Math.random().toString(36).substr(2, 6).toUpperCase();
    if (isSupabase) {
      await supabase.from('couples').insert([{ id: coupleId }]);
      await supabase.from('users').update({ coupleId }).eq('id', userId);
    } else {
      sqliteDb.prepare("INSERT INTO couples (id) VALUES (?)").run(coupleId);
      sqliteDb.prepare("UPDATE users SET coupleId = ? WHERE id = ?").run(coupleId, userId);
    }
    res.json({ coupleId });
  });

  app.post("/api/couple/join", async (req, res) => {
    const { userId, coupleId } = req.body;
    const cid = coupleId.toUpperCase();
    let couple;
    if (isSupabase) {
      const { data } = await supabase.from('couples').select('*').eq('id', cid).single();
      couple = data;
    } else {
      couple = sqliteDb.prepare("SELECT * FROM couples WHERE id = ?").get(cid);
    }

    if (couple) {
      if (isSupabase) {
        await supabase.from('users').update({ coupleId: cid }).eq('id', userId);
      } else {
        sqliteDb.prepare("UPDATE users SET coupleId = ? WHERE id = ?").run(cid, userId);
      }
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Código de casal inválido" });
    }
  });

  // Socket.io Logic
  const getRoomState = async (roomId: string) => {
    let users, couple, dailyMissions, quizResults, gratitudeNotes, spiritualCheckIn, redeemedRewards;
    const today = new Date().toISOString().split('T')[0];

    if (isSupabase) {
      const [uRes, cRes, mRes, qRes, gRes, sRes, rRes] = await Promise.all([
        supabase.from('users').select('*').eq('coupleId', roomId),
        supabase.from('couples').select('*').eq('id', roomId).single(),
        supabase.from('daily_missions').select('*').eq('coupleId', roomId).eq('date', today).single(),
        supabase.from('connection_quiz_results').select('*').eq('coupleId', roomId),
        supabase.from('gratitude_notes').select('*, users(name)').eq('coupleId', roomId).order('timestamp', { ascending: false }).limit(20),
        supabase.from('spiritual_checkins').select('*').eq('coupleId', roomId).eq('date', today).single(),
        supabase.from('redeemed_rewards').select('*').eq('coupleId', roomId).order('timestamp', { ascending: false }).limit(20)
      ]);
      users = uRes.data || [];
      couple = cRes.data;
      dailyMissions = mRes.data;
      quizResults = qRes.data || [];
      gratitudeNotes = (gRes.data || []).map((n: any) => ({ ...n, userName: n.users?.name }));
      spiritualCheckIn = sRes.data;
      redeemedRewards = rRes.data || [];
    } else {
      users = sqliteDb.prepare("SELECT * FROM users WHERE coupleId = ?").all(roomId);
      couple = sqliteDb.prepare("SELECT * FROM couples WHERE id = ?").get(roomId);
      dailyMissions = sqliteDb.prepare("SELECT * FROM daily_missions WHERE coupleId = ? AND date = ?").get(roomId, today);
      quizResults = sqliteDb.prepare("SELECT * FROM connection_quiz_results WHERE coupleId = ?").all(roomId);
      gratitudeNotes = sqliteDb.prepare("SELECT g.*, u.name as userName FROM gratitude_notes g JOIN users u ON g.userId = u.id WHERE g.coupleId = ? ORDER BY g.timestamp DESC LIMIT 20").all(roomId);
      spiritualCheckIn = sqliteDb.prepare("SELECT * FROM spiritual_checkins WHERE coupleId = ? AND date = ?").get(roomId, today);
      redeemedRewards = sqliteDb.prepare("SELECT * FROM redeemed_rewards WHERE coupleId = ? ORDER BY timestamp DESC LIMIT 20").all(roomId);
    }

    return {
      roomId,
      users: users.reduce((acc: any, u: any) => ({
        ...acc,
        [u.id]: { ...u, completedTasks: typeof u.completedTasks === 'string' ? JSON.parse(u.completedTasks || '[]') : (u.completedTasks || []) }
      }), {}),
      relationshipContext: couple?.relationshipContext || '',
      dailyMissions: dailyMissions ? (typeof dailyMissions.missions === 'string' ? JSON.parse(dailyMissions.missions) : dailyMissions.missions) : undefined,
      connectionQuizResults: quizResults.reduce((acc: any, r: any) => ({
        ...acc,
        [r.userId]: { ...r, scores: typeof r.scores === 'string' ? JSON.parse(r.scores || '{}') : r.scores }
      }), {}),
      gratitudeNotes,
      redeemedRewards,
      spiritualCheckIn: spiritualCheckIn ? {
        ...spiritualCheckIn,
        answers: typeof spiritualCheckIn.answers === 'string' ? JSON.parse(spiritualCheckIn.answers || '{}') : spiritualCheckIn.answers
      } : undefined,
      isMeeknessModeActive: !!couple?.isMeeknessModeActive,
      meeknessModeStarterId: couple?.meeknessModeStarterId
    };
  };

  io.on("connection", (socket) => {
    socket.on("join-room", async (roomId) => {
      socket.join(roomId);
      const state = await getRoomState(roomId);
      io.to(roomId).emit("room-state", state);
    });

    socket.on("update-profile", async ({ roomId, userId, loveLanguage, secondaryLoveLanguage }) => {
      if (isSupabase) await supabase.from('users').update({ loveLanguage, secondaryLoveLanguage }).eq('id', userId);
      else sqliteDb.prepare("UPDATE users SET loveLanguage = ?, secondaryLoveLanguage = ? WHERE id = ?").run(loveLanguage, secondaryLoveLanguage, userId);
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("update-notes", async ({ roomId, userId, notes }) => {
      if (isSupabase) await supabase.from('users').update({ relationshipNotes: notes }).eq('id', userId);
      else sqliteDb.prepare("UPDATE users SET relationshipNotes = ? WHERE id = ?").run(notes, userId);
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("update-context", async ({ roomId, context }) => {
      if (isSupabase) await supabase.from('couples').update({ relationshipContext: context }).eq('id', roomId);
      else sqliteDb.prepare("UPDATE couples SET relationshipContext = ? WHERE id = ?").run(context, roomId);
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("set-daily-missions", async ({ roomId, missions }) => {
      const today = new Date().toISOString().split('T')[0];
      if (isSupabase) await supabase.from('daily_missions').upsert({ coupleId: roomId, date: today, missions: JSON.stringify(missions) });
      else sqliteDb.prepare("INSERT OR REPLACE INTO daily_missions (coupleId, date, missions) VALUES (?, ?, ?)").run(roomId, today, JSON.stringify(missions));
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("submit-connection-quiz", async ({ roomId, userId, scores }) => {
      if (isSupabase) await supabase.from('connection_quiz_results').upsert({ coupleId: roomId, userId, scores: JSON.stringify(scores) });
      else sqliteDb.prepare("INSERT OR REPLACE INTO connection_quiz_results (coupleId, userId, scores) VALUES (?, ?, ?)").run(roomId, userId, JSON.stringify(scores));
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("update-state", async ({ roomId, userId, mood, energy, cyclePhase }) => {
      if (isSupabase) await supabase.from('users').update({ mood, energy, cyclePhase }).eq('id', userId);
      else sqliteDb.prepare("UPDATE users SET mood = ?, energy = ?, cyclePhase = ? WHERE id = ?").run(mood, energy, cyclePhase, userId);
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("toggle-task", async ({ roomId, userId, taskId }) => {
      let user;
      if (isSupabase) {
        const { data } = await supabase.from('users').select('completedTasks, loveCoins').eq('id', userId).single();
        user = data;
      } else {
        user = sqliteDb.prepare("SELECT completedTasks, loveCoins FROM users WHERE id = ?").get(userId);
      }

      if (user) {
        let tasks = typeof user.completedTasks === 'string' ? JSON.parse(user.completedTasks || '[]') : (user.completedTasks || []);
        let coins = user.loveCoins || 0;
        const index = tasks.indexOf(taskId);
        if (index > -1) { tasks.splice(index, 1); coins = Math.max(0, coins - 10); }
        else { tasks.push(taskId); coins += 10; }
        
        if (isSupabase) await supabase.from('users').update({ completedTasks: JSON.stringify(tasks), loveCoins: coins }).eq('id', userId);
        else sqliteDb.prepare("UPDATE users SET completedTasks = ?, loveCoins = ? WHERE id = ?").run(JSON.stringify(tasks), coins, userId);
        io.to(roomId).emit("room-state", await getRoomState(roomId));
      }
    });

    socket.on("redeem-reward", async ({ roomId, userId, rewardId, title, cost }) => {
      let user;
      if (isSupabase) {
        const { data } = await supabase.from('users').select('loveCoins').eq('id', userId).single();
        user = data;
      } else {
        user = sqliteDb.prepare("SELECT loveCoins FROM users WHERE id = ?").get(userId);
      }

      if (user && user.loveCoins >= cost) {
        const newCoins = user.loveCoins - cost;
        const id = Math.random().toString(36).substr(2, 9);
        if (isSupabase) {
          await supabase.from('users').update({ loveCoins: newCoins }).eq('id', userId);
          await supabase.from('redeemed_rewards').insert([{ id, coupleId: roomId, userId, rewardId, title }]);
        } else {
          sqliteDb.prepare("UPDATE users SET loveCoins = ? WHERE id = ?").run(newCoins, userId);
          sqliteDb.prepare("INSERT INTO redeemed_rewards (id, coupleId, userId, rewardId, title) VALUES (?, ?, ?, ?, ?)").run(id, roomId, userId, rewardId, title);
        }
        io.to(roomId).emit("room-state", await getRoomState(roomId));
      }
    });

    socket.on("mark-reward-used", async ({ roomId, rewardId }) => {
      if (isSupabase) await supabase.from('redeemed_rewards').update({ status: 'used' }).eq('id', rewardId);
      else sqliteDb.prepare("UPDATE redeemed_rewards SET status = 'used' WHERE id = ?").run(rewardId);
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("post-gratitude", async ({ roomId, userId, content }) => {
      const id = Math.random().toString(36).substr(2, 9);
      if (isSupabase) await supabase.from('gratitude_notes').insert([{ id, coupleId: roomId, userId, content }]);
      else sqliteDb.prepare("INSERT INTO gratitude_notes (id, coupleId, userId, content) VALUES (?, ?, ?, ?)").run(id, roomId, userId, content);
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("set-spiritual-checkin", async ({ roomId, checkIn }) => {
      const today = new Date().toISOString().split('T')[0];
      const data = { coupleId: roomId, date: today, verse: checkIn.verse, reflection: checkIn.reflection, question: checkIn.question, answers: JSON.stringify(checkIn.answers || {}) };
      if (isSupabase) await supabase.from('spiritual_checkins').upsert(data);
      else sqliteDb.prepare("INSERT OR REPLACE INTO spiritual_checkins (coupleId, date, verse, reflection, question, answers) VALUES (?, ?, ?, ?, ?, ?)").run(roomId, today, data.verse, data.reflection, data.question, data.answers);
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });

    socket.on("answer-spiritual-checkin", async ({ roomId, userId, answer }) => {
      const today = new Date().toISOString().split('T')[0];
      let checkIn;
      if (isSupabase) {
        const { data } = await supabase.from('spiritual_checkins').select('answers').eq('coupleId', roomId).eq('date', today).single();
        checkIn = data;
      } else {
        checkIn = sqliteDb.prepare("SELECT answers FROM spiritual_checkins WHERE coupleId = ? AND date = ?").get(roomId, today);
      }

      if (checkIn) {
        const answers = typeof checkIn.answers === 'string' ? JSON.parse(checkIn.answers || '{}') : (checkIn.answers || {});
        answers[userId] = answer;
        if (isSupabase) await supabase.from('spiritual_checkins').update({ answers: JSON.stringify(answers) }).eq('coupleId', roomId).eq('date', today);
        else sqliteDb.prepare("UPDATE spiritual_checkins SET answers = ? WHERE coupleId = ? AND date = ?").run(JSON.stringify(answers), roomId, today);
        io.to(roomId).emit("room-state", await getRoomState(roomId));
      }
    });

    socket.on("toggle-meekness", async ({ roomId, userId, active }) => {
      if (isSupabase) await supabase.from('couples').update({ isMeeknessModeActive: active ? 1 : 0, meeknessModeStarterId: active ? userId : null }).eq('id', roomId);
      else sqliteDb.prepare("UPDATE couples SET isMeeknessModeActive = ?, meeknessModeStarterId = ? WHERE id = ?").run(active ? 1 : 0, active ? userId : null, roomId);
      io.to(roomId).emit("room-state", await getRoomState(roomId));
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => res.sendFile(path.join(__dirname, "dist", "index.html")));
  }

  httpServer.listen(PORT, "0.0.0.0", () => console.log(`Server running on http://localhost:${PORT}`));
}

startServer();
