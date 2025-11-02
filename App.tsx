
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { AppStatus, ImageType, ImageToProcess, OptimizedImage, AspectRatio } from './types';
import { sanitizeFilename, processImage, downloadBlob } from './utils/fileUtils';
import AnimatedBackground from './AnimatedBackground';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [imagesToProcess, setImagesToProcess] = useState<ImageToProcess[]>([]);
  const [optimizedImages, setOptimizedImages] = useState<OptimizedImage[]>([]);
  const [commonFileName, setCommonFileName] = useState<string>('my image');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('4:3');
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem('theme') || 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const files = [...event.target.files];
      const newImages: ImageToProcess[] = files.map((file, index) => ({
        id: `${Date.now()}-${index}`,
        file,
        previewUrl: URL.createObjectURL(file),
        settings: {
          individualName: '',
          type: ImageType.ADDITIONAL,
        },
      }));
      setImagesToProcess(newImages);
      setStatus(AppStatus.CONFIGURING);
    }
  };
  
  const updateImageSetting = <K extends keyof ImageToProcess['settings']>(
    id: string, 
    key: K, 
    value: ImageToProcess['settings'][K]
  ) => {
    setImagesToProcess(prev =>
      prev.map(img =>
        img.id === id ? { ...img, settings: { ...img.settings, [key]: value } } : img
      )
    );
  };

  const handleOptimize = async () => {
    setStatus(AppStatus.PROCESSING);
    const results: OptimizedImage[] = [];

    for (const image of imagesToProcess) {
      const finalNameRaw = image.settings.individualName || commonFileName;
      const sanitized = sanitizeFilename(finalNameRaw);
      const fileName = `${sanitized}.webp`;

      try {
        const blob = await processImage(image.file, image.settings.type, aspectRatio);
        results.push({
          id: image.id,
          blob,
          previewUrl: URL.createObjectURL(blob),
          fileName,
          originalSize: image.file.size,
          optimizedSize: blob.size,
        });
      } catch (error) {
        console.error(`Failed to process ${image.file.name}:`, error);
        // Optionally, add user-facing error handling here
      }
    }
    setOptimizedImages(results);
    setStatus(AppStatus.DONE);
  };

  const handleStartOver = () => {
    imagesToProcess.forEach(img => URL.revokeObjectURL(img.previewUrl));
    optimizedImages.forEach(img => URL.revokeObjectURL(img.previewUrl));
    
    setImagesToProcess([]);
    setOptimizedImages([]);
    setCommonFileName('my image');
    setAspectRatio('4:3');
    setStatus(AppStatus.IDLE);
  };

  const handleDownloadAll = () => {
    optimizedImages.forEach((image, index) => {
      setTimeout(() => {
        downloadBlob(image.blob, image.fileName);
      }, index * 200);
    });
  };

  return (
    <div className="relative min-h-screen">
      <AnimatedBackground theme={theme} />
      <main className="relative z-10 min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-4xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 sm:p-8 space-y-6 transition-all duration-300 ring-1 ring-black/5 dark:ring-white/10">
            <Header onToggleTheme={toggleTheme} theme={theme} />
            
            {status !== AppStatus.DONE && (
                <GlobalSettings 
                    commonFileName={commonFileName}
                    onCommonFileNameChange={setCommonFileName}
                    aspectRatio={aspectRatio}
                    onAspectRatioChange={setAspectRatio}
                    isProcessing={status === AppStatus.PROCESSING}
                />
            )}

            {status === AppStatus.IDLE && <UploadPrompt onFileSelect={handleFileSelect} />}
            
            {(status === AppStatus.CONFIGURING || status === AppStatus.PROCESSING) && (
            <ConfigScreen
                images={imagesToProcess}
                commonFileName={commonFileName}
                onUpdateImageSetting={updateImageSetting}
                onOptimize={handleOptimize}
                isProcessing={status === AppStatus.PROCESSING}
                onClear={handleStartOver}
            />
            )}

            {status === AppStatus.DONE && (
            <ResultsScreen
                images={optimizedImages}
                onDownloadAll={handleDownloadAll}
                onStartOver={handleStartOver}
            />
            )}
      </div>
      </main>
    </div>
  );
};

const ThemeToggle: React.FC<{ onToggle: () => void; theme: string }> = ({ onToggle, theme }) => (
    <button
      onClick={onToggle}
      className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-slate-800 transition-colors"
      aria-label="Toggle theme"
    >
      {theme === 'light' ? (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
      )}
    </button>
);


const Header: React.FC<{ onToggleTheme: () => void; theme: string }> = ({ onToggleTheme, theme }) => (
  <header className="relative text-center border-b border-slate-200/80 dark:border-slate-700/80 pb-4">
    <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">JUHA Img Optimizer</h1>
    <p className="text-slate-500 dark:text-slate-400 mt-1">Blogger용 이미지 최적화 프로그램</p>
    <div className="absolute top-0 right-0 -mt-2 sm:-mt-4">
        <ThemeToggle onToggle={onToggleTheme} theme={theme} />
    </div>
  </header>
);

interface UploadPromptProps {
  onFileSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
}
const UploadPrompt: React.FC<UploadPromptProps> = ({ onFileSelect }) => (
  <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50/50 dark:bg-slate-700/20">
    <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
    <p className="mt-4 text-slate-600 dark:text-slate-300">최적화할 이미지를 선택하거나 여기에 드래그하세요.</p>
    <label className="mt-6 cursor-pointer bg-indigo-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-indigo-700 transition-colors">
      이미지 선택
      <input type="file" multiple accept="image/*" className="hidden" onChange={onFileSelect} />
    </label>
  </div>
);

interface GlobalSettingsProps {
    commonFileName: string;
    onCommonFileNameChange: (value: string) => void;
    aspectRatio: AspectRatio;
    onAspectRatioChange: (value: AspectRatio) => void;
    isProcessing: boolean;
}
const GlobalSettings: React.FC<GlobalSettingsProps> = ({ commonFileName, onCommonFileNameChange, aspectRatio, onAspectRatioChange, isProcessing }) => (
    <div className="p-4 bg-slate-50/50 dark:bg-slate-700/30 rounded-lg border border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
        <div>
            <label htmlFor="commonName" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">공통 파일명</label>
            <input 
                id="commonName"
                type="text"
                value={commonFileName}
                onChange={(e) => onCommonFileNameChange(e.target.value)}
                placeholder="예: my-image"
                disabled={isProcessing}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white/70 dark:bg-slate-800/70 dark:text-slate-200"
            />
        </div>
        <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">종횡비 (Aspect Ratio)</label>
            <fieldset className="flex items-center gap-x-4 flex-wrap" disabled={isProcessing}>
                <RadioOption id="ar-none" name="aspect-ratio" value="none" checked={aspectRatio === 'none'} onChange={(e) => onAspectRatioChange(e.target.value as AspectRatio)} label="원본" />
                <RadioOption id="ar-1-1" name="aspect-ratio" value="1:1" checked={aspectRatio === '1:1'} onChange={(e) => onAspectRatioChange(e.target.value as AspectRatio)} label="1:1" />
                <RadioOption id="ar-3-2" name="aspect-ratio" value="3:2" checked={aspectRatio === '3:2'} onChange={(e) => onAspectRatioChange(e.target.value as AspectRatio)} label="3:2" />
                <RadioOption id="ar-16-9" name="aspect-ratio" value="16:9" checked={aspectRatio === '16:9'} onChange={(e) => onAspectRatioChange(e.target.value as AspectRatio)} label="16:9" />
                <RadioOption id="ar-4-3" name="aspect-ratio" value="4:3" checked={aspectRatio === '4:3'} onChange={(e) => onAspectRatioChange(e.target.value as AspectRatio)} label="4:3" />
            </fieldset>
        </div>
    </div>
);


interface ConfigScreenProps {
  images: ImageToProcess[];
  commonFileName: string;
  onUpdateImageSetting: <K extends keyof ImageToProcess['settings']>(id: string, key: K, value: ImageToProcess['settings'][K]) => void;
  onOptimize: () => void;
  isProcessing: boolean;
  onClear: () => void;
}
const ConfigScreen: React.FC<ConfigScreenProps> = ({ 
    images, 
    commonFileName, 
    onUpdateImageSetting, 
    onOptimize, 
    isProcessing, 
    onClear 
}) => (
  <div className="space-y-6">
    <div className="space-y-4">
      {images.map(image => (
        <ImageConfigCard key={image.id} image={image} onUpdate={onUpdateImageSetting} isProcessing={isProcessing} commonFileName={commonFileName} />
      ))}
    </div>
    <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200/80 dark:border-slate-700/80">
        <button onClick={onClear} disabled={isProcessing} className="bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-lg hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600 transition-colors disabled:opacity-50">초기화</button>
        <button onClick={onOptimize} disabled={isProcessing} className="bg-indigo-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center">
            {isProcessing && <Spinner />}
            이미지 최적화
        </button>
    </div>
  </div>
);

const Spinner: React.FC = () => (
    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);


interface ImageConfigCardProps {
    image: ImageToProcess;
    commonFileName: string;
    onUpdate: <K extends keyof ImageToProcess['settings']>(id: string, key: K, value: ImageToProcess['settings'][K]) => void;
    isProcessing: boolean;
}
const ImageConfigCard: React.FC<ImageConfigCardProps> = ({ image, commonFileName, onUpdate, isProcessing }) => {
    const finalFileName = useMemo(() => {
        const baseName = image.settings.individualName || commonFileName;
        return `${sanitizeFilename(baseName)}.webp`;
    }, [image.settings.individualName, commonFileName]);

    return (
        <div className="flex flex-col sm:flex-row items-center gap-4 p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-white/60 dark:bg-slate-900/40">
            <img src={image.previewUrl} alt="preview" className="w-20 h-20 object-cover rounded-md flex-shrink-0" />
            <div className="flex-grow w-full space-y-3">
                <input 
                    type="text"
                    placeholder="개별 파일명 (선택)"
                    value={image.settings.individualName}
                    onChange={(e) => onUpdate(image.id, 'individualName', e.target.value)}
                    disabled={isProcessing}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white/70 dark:bg-slate-800/70 dark:text-slate-200"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">최종 파일명: <span className="font-medium text-slate-600 dark:text-slate-300">{finalFileName}</span></p>
            </div>
            <fieldset className="flex flex-wrap gap-4 sm:flex-nowrap sm:flex-col sm:gap-2 sm:items-start" disabled={isProcessing}>
                <RadioOption id={`${image.id}-main`} name={`type-${image.id}`} value={ImageType.MAIN} checked={image.settings.type === ImageType.MAIN} onChange={(e) => onUpdate(image.id, 'type', e.target.value as ImageType)} label="대표 (1200px)" />
                <RadioOption id={`${image.id}-add`} name={`type-${image.id}`} value={ImageType.ADDITIONAL} checked={image.settings.type === ImageType.ADDITIONAL} onChange={(e) => onUpdate(image.id, 'type', e.target.value as ImageType)} label="추가 (800px)" />
                <RadioOption id={`${image.id}-thumb`} name={`type-${image.id}`} value={ImageType.THUMBNAIL} checked={image.settings.type === ImageType.THUMBNAIL} onChange={(e) => onUpdate(image.id, 'type', e.target.value as ImageType)} label="썸네일 (400px)" />
            </fieldset>
        </div>
    );
};

interface RadioOptionProps {
    id: string;
    name: string;
    value: string;
    checked: boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    label: string;
}
const RadioOption: React.FC<RadioOptionProps> = ({ id, name, value, checked, onChange, label }) => (
    <div className="flex items-center">
        <input id={id} name={name} type="radio" value={value} checked={checked} onChange={onChange} className="h-4 w-4 text-indigo-600 border-slate-300 dark:border-slate-500 focus:ring-indigo-500 bg-slate-100 dark:bg-slate-700" />
        <label htmlFor={id} className="ml-2 block text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">{label}</label>
    </div>
);


interface ResultsScreenProps {
  images: OptimizedImage[];
  onDownloadAll: () => void;
  onStartOver: () => void;
}
const ResultsScreen: React.FC<ResultsScreenProps> = ({ images, onDownloadAll, onStartOver }) => (
  <div className="space-y-6">
    <div className="text-center">
      <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">최적화 완료!</h2>
      <p className="text-slate-500 dark:text-slate-400">{images.length}개의 이미지가 성공적으로 처리되었습니다.</p>
    </div>
    <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
      {images.map(image => <ResultCard key={image.id} image={image} />)}
    </div>
    <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200/80 dark:border-slate-700/80">
      <button onClick={onStartOver} className="bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-lg hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600 transition-colors">새로 시작</button>
      <button onClick={onDownloadAll} className="bg-indigo-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-indigo-700 transition-colors">모든 이미지 다운로드</button>
    </div>
  </div>
);

const formatBytes = (bytes: number, decimals = 2): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

interface ResultCardProps {
    image: OptimizedImage;
}
const ResultCard: React.FC<ResultCardProps> = ({ image }) => {
    const sizeReduction = ((image.originalSize - image.optimizedSize) / image.originalSize) * 100;

    return (
        <div className="flex items-center gap-4 p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-white/60 dark:bg-slate-900/40">
            <img src={image.previewUrl} alt={image.fileName} className="w-20 h-20 object-cover rounded-md flex-shrink-0" />
            <div className="flex-grow overflow-hidden">
                <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{image.fileName}</p>
                <div className="flex items-center text-sm text-slate-500 dark:text-slate-400 gap-2">
                    <span>{formatBytes(image.originalSize)}</span>
                    <span>→</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">{formatBytes(image.optimizedSize)}</span>
                    <span className="text-green-600 dark:text-green-400 font-bold ml-2">({sizeReduction.toFixed(1)}%↓)</span>
                </div>
            </div>
            <button onClick={() => downloadBlob(image.blob, image.fileName)} className="bg-slate-100 text-slate-600 text-sm font-semibold py-2 px-3 rounded-lg hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 transition-colors flex-shrink-0">개별 다운로드</button>
        </div>
    );
};


export default App;