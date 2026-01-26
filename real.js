const express = require('express');
const path = require('path');
const jwt = require('jsonwebtoken');
// const passport = require('passport');
// const GoogleStrategy = require('passport-google-oauth20').Strategy;
const cors = require('cors');
const fs = require('fs').promises;

const app = express();
const http = require('http').createServer(app);
const { Server } = require('socket.io');
const io = new Server(http);

const usersocketmap = {};
const PORT = process.env.PORT || 3500;
const JWT_SECRET = 'olawalesecret';

app.use(cors('*'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('./public'));
// app.use(passport.initialize());

const getPath = (file) => path.join(__dirname, file);

async function readJSON(file) {
  try {
    const data = await fs.readFile(getPath(file), 'utf8');
    return JSON.parse(data || '[]');
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.writeFile(getPath(file), '[]');
      return [];
    }
    throw err;
  }
}

async function writeJSON(file, data) {
  await fs.writeFile(getPath(file), JSON.stringify(data, null, 2));
}

// ------------------- Google OAuth -------------------
// passport.use(
//   new GoogleStrategy(
//     {
//       clientID: 'GOOGLE_CLIENT_ID',
//       clientSecret: 'GOOGLE_CLIENT_SECRET',
//       callbackURL: 'http://localhost:3500/auth/google/callback'
//     },
//     (accessToken, refreshToken, profile, done) => {
//       const user = {
//         id: profile.id,
//         name: profile.displayName,
//         email: profile.emails[0].value
//       };
//       done(null, user);
//     }
//   )
// );

// ------------------- JWT Middleware -------------------
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.sendStatus(401);

  const token = authHeader.split(' ')[1];
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.sendStatus(403);
    req.user = decoded.user;
    next();
  });
}

// ------------------- Local Login -------------------
app.post('/login', async (req, res) => {
  const { id, password } = req.body;
  if (!id || !password) return res.sendStatus(400);

  const users = await readJSON('user.json');
  const exist = users.find(u => u.id == id && u.password === password);

  if (!exist) {
    return res.status(401).json("No user found or wrong password");
  }

  const token = jwt.sign(
    { user: { id: exist.id, name: exist.name } },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  res.json({ token, redirect: '/homepage' });
});

// ------------------- Register -------------------
app.post('/register', async (req, res) => {
  const id = Date.now();
  const { name, password } = req.body;
  if (!name || !password) return res.sendStatus(400);

  const users = await readJSON('user.json');
  users.push({ id, name, password });
  await writeJSON('user.json', users);

  const token = jwt.sign(
    { user: { id, name } },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  res.json({ token, location: '/index' });
});

// ------------------- Socket.IO -------------------
io.on('connection', (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on('register', (token) => {
    jwt.verify(token, JWT_SECRET, (err, authdata) => {
      if (err) return;
      const userid = authdata.user.id;
      socket.userid = userid;
      usersocketmap[userid] = socket.id;
    });
  });

  socket.on('send_message', async ({ touserid, message }) => {
    const userid = socket.userid;
    if (!userid) return;

    const targetsocket = usersocketmap[touserid];

    if (targetsocket) {
      io.to(targetsocket).emit('message', { from: userid, message });
    }

    let messagesdb = await readJSON('messagesdb.json');

    let convo = messagesdb.find(c =>
      (c.user1 === userid && c.user2 === touserid) ||
      (c.user1 === touserid && c.user2 === userid)
    );

    if (!convo) {
      convo = { user1: userid, user2: touserid, messages: [] };
      messagesdb.push(convo);
    }

    convo.messages.push({ from: userid, message, date: Date.now() });
    await writeJSON('messagesdb.json', messagesdb);
  });

  socket.on('disconnect', () => {
    for (const userid in usersocketmap) {
      if (usersocketmap[userid] === socket.id) {
        delete usersocketmap[userid];
        break;
      }
    }
  });
});

// ------------------- Routes -------------------
app.get('/', (req, res) => res.redirect('/registerpage'));
app.get('/registerpage', (req, res) => res.sendFile(path.join(__dirname, 'views', 'registerpage.html')));
app.get('/index', verifyToken, (req, res) => res.sendFile(path.join(__dirname, 'views', 'index.html')));
app.get('/protected', (req, res) => res.sendFile(path.join(__dirname, 'views', 'protected.html')));

// -------------------- Start Server -------------------
http.listen(PORT, () => console.log(`Server running on port ${PORT}`));