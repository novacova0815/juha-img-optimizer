import { ImageType, AspectRatio } from '../types';

// Korean Transliteration Constants
const INITIAL_CONSONANTS = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MEDIAL_VOWELS = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const FINAL_CONSONANTS = ['', 'g', 'kk', 'gs', 'n', 'nj', 'nh', 'd', 'l', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'b', 'bs', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', 'h'];
const HANGUL_START_CODE = 0xAC00;
const HANGUL_END_CODE = 0xD7A3;

const transliterateKorean = (text: string): string => {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const code = char.charCodeAt(0);

    if (code >= HANGUL_START_CODE && code <= HANGUL_END_CODE) {
      const unicode = code - HANGUL_START_CODE;
      const initialIndex = Math.floor(unicode / 588);
      const medialIndex = Math.floor((unicode % 588) / 21);
      const finalIndex = unicode % 21;
      result += INITIAL_CONSONANTS[initialIndex] + MEDIAL_VOWELS[medialIndex] + FINAL_CONSONANTS[finalIndex];
    } else {
      result += char;
    }
  }
  return result;
};

export const sanitizeFilename = (rawName: string): string => {
  if (!rawName) return '';
  const transliterated = transliterateKorean(rawName);
  return transliterated
    .toLowerCase()
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/[^a-z0-9-]/g, '') // Remove invalid characters
    .replace(/-+/g, '-'); // Replace multiple hyphens with a single one
};

const getAspectRatioFromString = (ratioStr: AspectRatio): number | null => {
  if (ratioStr === 'none') return null;
  const parts = ratioStr.split(':');
  if (parts.length !== 2) return null;
  const width = parseFloat(parts[0]);
  const height = parseFloat(parts[1]);
  if (isNaN(width) || isNaN(height) || height === 0) return null;
  return width / height;
};


export const processImage = (file: File, type: ImageType, aspectRatio: AspectRatio): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Could not get canvas context.'));
        }

        let targetWidth: number;
        let quality: number;

        switch (type) {
          case ImageType.MAIN:
            targetWidth = 1200;
            quality = 0.82;
            break;
          case ImageType.ADDITIONAL:
            targetWidth = 800;
            quality = 0.77;
            break;
          case ImageType.THUMBNAIL:
            targetWidth = 400;
            quality = 0.75;
            break;
          default:
            targetWidth = 800; // Fallback
            quality = 0.77;
            break;
        }
        
        const targetRatio = getAspectRatioFromString(aspectRatio);

        if (targetRatio === null) {
          // Original aspect ratio logic
          const originalRatio = img.height / img.width;
          canvas.width = targetWidth;
          canvas.height = targetWidth * originalRatio;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        } else {
          // Cropping logic
          canvas.width = targetWidth;
          canvas.height = targetWidth / targetRatio;

          let sx = 0, sy = 0, sWidth = img.width, sHeight = img.height;
          const sourceRatio = img.width / img.height;

          if (sourceRatio > targetRatio) { // Image is wider, crop sides
            sWidth = img.height * targetRatio;
            sx = (img.width - sWidth) / 2;
          } else if (sourceRatio < targetRatio) { // Image is taller, crop top/bottom
            sHeight = img.width / targetRatio;
            sy = (img.height - sHeight) / 2;
          }
          
          ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, canvas.width, canvas.height);
        }

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Canvas to Blob conversion failed.'));
            }
          },
          'image/webp',
          quality
        );
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const downloadBlob = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
