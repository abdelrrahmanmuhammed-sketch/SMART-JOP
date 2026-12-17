const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'db.json');

function defaultData() {
  return {
    workers: {},
    companies: {},
    jobs: [],
    applications: [],
    notifications: [],
    messages: [],
    chats: [],
    adRequests: []
  };
}

function ensureDb() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData(), null, 2), 'utf8');
  }
}

function readDb() {
  ensureDb();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return Object.assign(defaultData(), JSON.parse(raw || '{}'));
  } catch (err) {
    console.error('Error reading database:', err);
    return defaultData();
  }
}

function writeDb(data) {
  ensureDb();
  const merged = Object.assign(defaultData(), data || {});
  const tmpFile = DB_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(merged, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
  return merged;
}

module.exports = { readDb, writeDb, DB_FILE };
