import jwt from 'jsonwebtoken';

export const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: '14d',
  });

export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);
