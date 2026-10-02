import multer from 'multer';
import { Readable } from 'stream';
import cloudinary from '../config/cloudinary.config.js';

// Store file in memory as Buffer — we stream it to Cloudinary
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

/**
 * Streams a buffer to Cloudinary and returns the upload result.
 * @param {Buffer} buffer - File buffer from multer memoryStorage
 * @param {string} folder - Cloudinary folder path
 * @param {string} [publicId] - Optional existing public_id to overwrite
 */
export const uploadToCloudinary = (buffer, folder, publicId = undefined) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        ...(publicId && { public_id: publicId, overwrite: true }),
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    const readable = new Readable();
    readable.push(buffer);
    readable.push(null);
    readable.pipe(uploadStream);
  });
};

/**
 * Deletes an image from Cloudinary by its public_id.
 * Safe to call even if publicId is null/undefined.
 */
export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId);
};
