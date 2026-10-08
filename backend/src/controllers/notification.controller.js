import User from '../models/user.model.js';

export const registerPushToken = async (req, res, next) => {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    if (token.length < 20 || token.length > 4096) {
      return res.status(400).json({ success: false, message: 'A valid push token is required.' });
    }

    await User.updateOne({ _id: req.user.id }, { $addToSet: { fcmTokens: token } });
    res.status(200).json({ success: true, message: 'Push notifications enabled.' });
  } catch (err) {
    next(err);
  }
};

export const removePushToken = async (req, res, next) => {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    if (!token) return res.status(400).json({ success: false, message: 'Push token is required.' });

    await User.updateOne({ _id: req.user.id }, { $pull: { fcmTokens: token } });
    res.status(200).json({ success: true, message: 'Push notifications disabled.' });
  } catch (err) {
    next(err);
  }
};
