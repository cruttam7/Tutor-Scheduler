// Makes the first admin: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... npm run create-admin
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Admin = require('./Admin');

async function createAdmin() {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_USERNAME = 'admin' } = process.env;
  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD first.');
  }
  await mongoose.connect(MONGO_URI);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (await Admin.findOne({ email })) {
    console.log('That admin already exists.');
    return;
  }
  await Admin.create({
    username: ADMIN_USERNAME,
    email,
    password: await bcrypt.hash(ADMIN_PASSWORD, 10)
  });
  console.log('Admin created.');
}

createAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
