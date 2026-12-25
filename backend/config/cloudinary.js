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
      resource_type: 'auto',
    });
    return result.secure_url;
  } finally {
    // Clean up temporary file from local uploads folder
    fs.unlink(filePath, () => {});
  }
};

export const deleteFromCloudinary = async (secureUrl) => {
  if (!isCloudinaryConfigured() || !secureUrl || !secureUrl.includes('res.cloudinary.com')) {
    return;
  }
  try {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const isVideo = /\/video\/upload\//.test(secureUrl);
    const match = secureUrl.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+$/);
    if (!match || !match[1]) return;
    await cloudinary.uploader.destroy(match[1], {
      resource_type: isVideo ? 'video' : 'image',
    });
  } catch {
    // non-fatal cleanup error
  }
};

export default cloudinary;
