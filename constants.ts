
import { ColorOption, TextPosition } from './types';

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1080;

export const DEFAULT_TITLE = '우리집 도서관';
export const DEFAULT_SUBTITLE = '아이와 엄마가 책과 함께 성장하는 곳';
export const DEFAULT_FILENAME = 'MyFamilyLibrary';
export const DEFAULT_TEXT_POSITION = TextPosition.Bottom;
export const DEFAULT_BRIGHTNESS = 0;

export const COLOR_PALETTE: ColorOption[] = [
  { name: 'Beige', hex: '#F5E3C6' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Brown', hex: '#4B3621' },
  { name: 'Navy', hex: '#1F3A5F' },
  { name: 'Pink', hex: '#F4C2C2' },
];

export const DEFAULT_COLOR = COLOR_PALETTE[0].hex;

export const BRIGHTNESS_LEVELS = [
  { name: '0%', value: 0 },
  { name: '+10%', value: 0.1 },
  { name: '+20%', value: 0.2 },
];

export const DOWNLOAD_FORMATS = [
  { name: 'WebP', value: 'webp' },
  { name: 'PNG', value: 'png' },
  { name: 'JPEG', value: 'jpeg' },
];

export const DOWNLOAD_SIZES = [
  { name: '400px', value: 400 },
  { name: '800px', value: 800 },
  { name: '1200px', value: 1200 },
];

export const DEFAULT_DOWNLOAD_FORMAT = 'webp';
export const DEFAULT_DOWNLOAD_SIZE = 400;
