import initSqlJs from 'sql.js'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import fs from 'fs'
import bcrypt from 'bcrypt'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const DB_PATH = join(__dirname, '..', 'data', 'qoder.db')

let db = null

export async function getDb() {
  if (db) return db

  const SQL = await initSqlJs()

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  db.run('PRAGMA journal_mode = WAL')
  db.run('PRAGMA foreign_keys = ON')
  initSchema()
  return db
}

function initSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL DEFAULT 'light',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'link',
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `)

  saveDb()
}

function saveDb() {
  if (db) {
    const data = db.export()
    const buffer = Buffer.from(data)
    fs.writeFileSync(DB_PATH, buffer)
  }
}

export function runQuery(sql, params = []) {
  const stmt = db.prepare(sql)
  if (sql.trim().toUpperCase().startsWith('SELECT') || sql.trim().toUpperCase().startsWith('WITH')) {
    stmt.bind(params)
    const rows = []
    while (stmt.step()) {
      rows.push(stmt.getAsObject())
    }
    stmt.free()
    return rows
  } else {
    stmt.run(params)
    const info = {
      lastInsertRowid: db.exec("SELECT last_insert_rowid() as id")[0]?.values[0][0],
      changes: db.getRowsModified(),
    }
    stmt.free()
    saveDb()
    return info
  }
}

export function getOne(sql, params = []) {
  const rows = runQuery(sql, params)
  return rows[0] || null
}

export function saveDbSync() {
  saveDb()
}

export async function seedDefaultUser() {
  const existing = getOne('SELECT id FROM users WHERE username = ?', ['demo'])
  if (existing) return

  const hash = await bcrypt.hash('demo1234', 12)

  runQuery(
    'INSERT INTO users (email, password_hash, username, display_name, bio, avatar_url) VALUES (?, ?, ?, ?, ?, ?)',
    ['demo@qoder.app', hash, 'demo', 'Demo User', 'Full-stack developer & creator. Building cool things on the internet.', '']
  )

  const userRow = getOne('SELECT id FROM users WHERE username = ?', ['demo'])
  const userId = userRow.id

  const links = [
    ['GitHub', 'https://github.com', 'github', 0],
    ['Twitter / X', 'https://twitter.com', 'twitter', 1],
    ['Portfolio', 'https://example.com', 'globe', 2],
    ['LinkedIn', 'https://linkedin.com', 'linkedin', 3],
    ['My Latest Project', 'https://example.com/project', 'sparkles', 4],
  ]

  for (const [title, url, icon, pos] of links) {
    runQuery(
      'INSERT INTO links (user_id, title, url, icon, position) VALUES (?, ?, ?, ?, ?)',
      [userId, title, url, icon, pos]
    )
  }

  console.log('Seeded demo user: demo@qoder.app / demo1234')
}
