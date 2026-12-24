import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';

const isPlaceholder = (val) =>
  !val ||
  val.startsWith('your_') ||
  val.trim() === '';

export const isCloudinaryConfigured = () =>
  !isPlaceholder(process.env.CLOUDINARY_CLOUD_NAME) &&
  !isPlaceholder(process.env.CLOUDINARY_API_KEY) &&
  !isPlaceholder(process.env.CLOUDINARY_API_SECRET);

export const uploadToCloudinary = async (filePath, folder = 'cartora/products') => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: 'image',
    });
    return result.secure_url;
  } finally {
    // Clean up temporary file from local uploads folder
    fs.unlink(filePath, () => {});
  }
};

export default cloudinary;
