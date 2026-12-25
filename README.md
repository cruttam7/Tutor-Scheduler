# Tutor Scheduler

[![CI](https://github.com/cruttam7/Tutor-Scheduler/actions/workflows/ci.yml/badge.svg)](https://github.com/cruttam7/Tutor-Scheduler/actions/workflows/ci.yml)

A tutoring platform with three kinds of account: **admin**, **tutor** and **student**. Built as a team
university project in 2025.

![Home page](docs/home.jpg)

| Admin | Tutor | Student |
| --- | --- | --- |
| Registers and manages tutors | Creates student accounts | Sees upcoming classes |
| Sees sign-ups, logins and course numbers | Books classes on a calendar | Submits assignments |
| Messages tutors and students | Takes weekly attendance, sets work, grades it | Messages their tutor, sees grades |

New accounts and forgotten passwords are handled by email, with links that expire after 15 minutes.

**Built with** Node.js, Express, MongoDB (Mongoose), express-session, bcrypt, Nodemailer, HTML, CSS and JavaScript.

## Run it

You need Node.js 20 or newer and a MongoDB database.

```bash
git clone https://github.com/cruttam7/Tutor-Scheduler && cd Tutor-Scheduler/backend
npm install
cp .env.example .env          # then fill it in
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='choose-one' npm run create-admin
npm start                     # http://localhost:3000/index.html
```

Run the tests with `npm test`. They don't need a database.

## Security review, December 2026

Going back over the project a year and a half later turned up real problems:

| Problem | Fix |
| --- | --- |
| Student records, attendance and private messages could be read without logging in | Every `/api` route needs a login, and [`access.js`](backend/access.js) sets who may see what |
| Anyone could send a message as someone else, because the server trusted the sender's address | The sender always comes from the login |
| One route sent password hashes to the browser | [`hideSecrets.js`](backend/models/hideSecrets.js) strips them from every reply |
| Settings, uploads and `node_modules` were committed | Removed and ignored, with `.env.example` as the guide |
| Old packages with known security holes | bcrypt, Nodemailer and Multer updated |

[`access.test.js`](backend/test/access.test.js) checks the access rules on every push.

**Still to do**

- Move to Mongoose 9. Version 8 uses a MongoDB driver with published security warnings.
- Limit repeated login attempts.
- Add tests that run against a real database. The current ones cover access rules only.
- Split `backend/index.js` (2,200 lines) into smaller files.

It is a student project, so please don't use it with real students' details.

## Team

- Uttam Dhakal ([@cruttam7](https://github.com/cruttam7)): backend and project management
- Manish Ranabhat ([@Manish-Ranabhat](https://github.com/Manish-Ranabhat))

The 2026 security review and clean-up was done with Claude, an AI assistant.
