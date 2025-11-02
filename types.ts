export enum AppStatus {
  IDLE = 'IDLE',
  CONFIGURING = 'CONFIGURING',
  PROCESSING = 'PROCESSING',
  DONE = 'DONE',
}

export enum ImageType {
  MAIN = 'main',
  ADDITIONAL = 'additional',
  THUMBNAIL = 'thumbnail',
}

export type AspectRatio = 'none' | '1:1' | '3:2' | '16:9' | '4:3';

export interface ImageToProcess {
  id: string;
  file: File;
  previewUrl: string;
  settings: {
    individualName: string;
    type: ImageType;
  };
}

export interface OptimizedImage {
  id: string;
  blob: Blob;
  previewUrl: string;
  fileName: string;
  originalSize: number;
  optimizedSize: number;
}