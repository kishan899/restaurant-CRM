import User from '../models/user.model.js';
import { getPushStatus as getOwnerPushStatus, sendTestPush as sendTestPushToOwner } from '../utils/push.utils.js';

export const getPushStatus = async (req, res, next) => {
  try {
    const status = await getOwnerPushStatus(req.user.id);
    console.info('[push-debug] Owner checked push status.', {
      ownerId: req.user.id,
      configured: status.configured,
      tokenCount: status.tokenCount,
      appUrlValid: status.appUrlValid,
      missingKeys: status.missingKeys,
    });
    res.status(200).json({ success: true, data: { push: status } });
  } catch (err) {
    next(err);
  }
};

export const sendTestPush = async (req, res, next) => {
  try {
    console.info('[push-debug] Owner requested test push.', { ownerId: req.user.id });
    const result = await sendTestPushToOwner(req.user.id);
    const statusCode = result.success ? 200 : result.reason === 'no-registered-tokens' ? 409 : 503;
    res.status(statusCode).json({
      success: result.success,
      message: result.success ? 'Test push sent.' : 'Test push could not be sent.',
      data: { result },
    });
  } catch (err) {
    console.error('[push-debug] Test push threw an error.', { ownerId: req.user.id, code: err.code, message: err.message });
    res.status(502).json({
      success: false,
      message: 'Firebase could not send the test push.',
      data: { result: { success: false, reason: 'firebase-send-error', failureCodes: [err.code || 'unknown-error'] } },
    });
  }
};

export const registerPushToken = async (req, res, next) => {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    if (token.length < 20 || token.length > 4096) {
      return res.status(400).json({ success: false, message: 'A valid push token is required.' });
    }

    const update = await User.updateOne({ _id: req.user.id }, { $addToSet: { fcmTokens: token } });
    const owner = await User.findById(req.user.id).select('+fcmTokens');
    console.info('[push-debug] Device token registered.', {
      ownerId: req.user.id,
      tokenLength: token.length,
      tokenCount: owner?.fcmTokens?.length || 0,
      newlyAdded: update.modifiedCount > 0,
    });
    res.status(200).json({ success: true, message: 'Push notifications enabled.' });
  } catch (err) {
    next(err);
  }
};

export const removePushToken = async (req, res, next) => {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    if (!token) return res.status(400).json({ success: false, message: 'Push token is required.' });

    const update = await User.updateOne({ _id: req.user.id }, { $pull: { fcmTokens: token } });
    console.info('[push-debug] Device token removed.', { ownerId: req.user.id, modified: update.modifiedCount > 0 });
    res.status(200).json({ success: true, message: 'Push notifications disabled.' });
  } catch (err) {
    next(err);
  }
};
