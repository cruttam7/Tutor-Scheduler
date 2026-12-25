const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const access = require('../access');
const app = require('../index');
const Student = require('../models/Student');

const listen = (target) =>
  new Promise((done) => {
    const server = target.listen(0, '127.0.0.1', () => done(server));
  });
const url = (server, path) => `http://127.0.0.1:${server.address().port}${path}`;

let real;
let rules;
before(async () => {
  real = await listen(app);

  // The same rules on a small app, with the login taken from a header.
  const small = express();
  small.use((req, res, next) => {
    req.session = JSON.parse(req.get('x-session') || '{}');
    next();
  });
  access.protect(small);
  small.use((req, res) => res.json({ ok: true }));
  rules = await listen(small);
});
after(() => {
  real.close();
  rules.close();
});

const amy = { student: { id: 's1', email: 'amy@example.com' } };
const tom = { tutor: { id: 't1', email: 'tom@example.com' } };
const ann = { admin: { id: 'a1', email: 'ann@example.com' } };

async function status(session, path, method = 'GET') {
  const headers = { 'x-session': JSON.stringify(session) };
  return (await fetch(url(rules, path), { method, headers })).status;
}

test('the real app refuses visitors who are not logged in', async () => {
  for (const [method, path] of [
    ['GET', '/api/students/64b000000000000000000001'],
    ['GET', '/api/messages/inbox/amy@example.com'],
    ['GET', '/api/messages/thread/a@example.com/b@example.com'],
    ['GET', '/api/attendance/records'],
    ['GET', '/api/tutor/recipients'],
    ['POST', '/api/events/create'],
    ['POST', '/api/messages/send'],
    ['GET', '/uploads/anything.pdf']
  ]) {
    assert.equal((await fetch(url(real, path), { method })).status, 401, `${method} ${path}`);
  }
  assert.equal((await fetch(url(real, '/course-distribution'))).status, 403);
});

test('the public pages still load', async () => {
  for (const page of ['/index.html', '/login.html', '/studentLogin.html', '/admin-login.html']) {
    assert.equal((await fetch(url(real, page))).status, 200, page);
  }
});

test('a message is only for the people in it', async () => {
  assert.equal(await status(amy, '/api/messages/inbox/Amy@Example.com'), 200);
  assert.equal(await status(amy, '/api/messages/inbox/tom@example.com'), 403);
  assert.equal(await status(ann, '/api/messages/inbox/tom@example.com'), 403);
  assert.equal(await status(amy, '/api/messages/inbox/mark-read/tom@example.com', 'PUT'), 403);
  assert.equal(await status(amy, '/api/messages/thread/amy@example.com/tom@example.com'), 200);
  assert.equal(await status(ann, '/api/messages/thread/amy@example.com/tom@example.com'), 403);
});

test('students see their own records, staff see all', async () => {
  assert.equal(await status(amy, '/api/students/s1'), 200);
  assert.equal(await status(amy, '/api/students/s2'), 403);
  assert.equal(await status(tom, '/api/students/s2'), 200);
  assert.equal(await status(amy, '/api/calendar/student-events/s2'), 403);
  assert.equal(await status(amy, '/api/attendance/all-names'), 403);
  assert.equal(await status(amy, '/api/events'), 403);
  assert.equal(await status(ann, '/api/attendance/records'), 200);
});

test('password hashes and reset tokens are not sent', () => {
  const json = new Student({
    studentName: 'Amy',
    password: 'hash',
    resetPasswordToken: 'token'
  }).toJSON();
  assert.equal(json.studentName, 'Amy');
  assert.ok(!('password' in json) && !('resetPasswordToken' in json));
});

test('tests never touch a database', () => {
  assert.equal(mongoose.connection.readyState, 0);
});
