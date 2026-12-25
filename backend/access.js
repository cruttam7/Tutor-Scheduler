// Who may see what. Every /api route needs a login; the rules below then stop
// one person from reading another person's records.

const ROLES = ['admin', 'tutor', 'student'];

const accounts = (req) => ROLES.filter((r) => req.session?.[r]).map((r) => req.session[r]);
const isStaff = (req) => Boolean(req.session?.admin || req.session?.tutor);
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
const ownsEmail = (req, email) => accounts(req).some((a) => same(a.email, email));
const ownsId = (req, id) => accounts(req).some((a) => String(a.id) === String(id));

const allowIf = (rule) => (req, res, next) =>
  rule(req) ? next() : res.status(403).json({ message: 'You do not have access to this.' });

const requireLogin = (req, res, next) =>
  accounts(req).length ? next() : res.status(401).json({ message: 'Please log in.' });

const requireStaff = allowIf(isStaff);
const ownEmail = allowIf((req) => ownsEmail(req, req.params.email));
const ownEmailOrStaff = allowIf((req) => isStaff(req) || ownsEmail(req, req.params.email));
const ownIdOrStaff = allowIf(
  (req) => isStaff(req) || ownsId(req, req.params.studentId || req.params.id)
);
const inConversation = allowIf(
  (req) => ownsEmail(req, req.params.sender) || ownsEmail(req, req.params.recipient)
);

function protect(app) {
  app.use('/api', requireLogin);

  // Private messages: only the people in them, staff included.
  app.get('/api/messages/inbox/:email', ownEmail);
  app.put('/api/messages/inbox/mark-read/:email', ownEmail);
  app.get('/api/messages/thread/:sender/:recipient', inConversation);

  // Student records: the student, or staff.
  app.get('/api/events/assigned-to/:email', ownEmailOrStaff);
  app.get('/api/calendar/student-events/:studentId', ownIdOrStaff);
  app.get('/api/attendance/student/:email', ownEmailOrStaff);
  // The two names below are routes of their own, not student ids.
  app.get('/api/students/:id', (req, res, next) =>
    ['min', 'detailed'].includes(req.params.id) ? next() : ownIdOrStaff(req, res, next)
  );

  // Lists that cover everyone: staff only.
  app.use('/course-distribution', requireStaff);
  app.get('/api/events', requireStaff);
  app.get('/api/events/:id', requireStaff);
  app.get('/api/events/created-by/:email', requireStaff);
  app.get('/api/tutor/recipients', requireStaff);
  app.get('/api/tutor/submissions', requireStaff);
  app.get('/api/students/assigned-to/:tutorId', requireStaff);
  app.get('/api/user/attendance-report', requireStaff);
  app.get('/api/attendance/records', requireStaff);
  app.get('/api/attendance/summary/:name', requireStaff);
  app.get('/api/attendance/all-names', requireStaff);
}

module.exports = { protect, requireLogin, requireStaff };
