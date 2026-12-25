// Password hashes and reset tokens never leave the server in a JSON reply.
const SECRET = ['password', 'resetPasswordToken', 'resetPasswordExpires'];

module.exports = (schema) => {
  schema.set('toJSON', {
    transform(doc, out) {
      for (const field of SECRET) delete out[field];
      return out;
    }
  });
};
