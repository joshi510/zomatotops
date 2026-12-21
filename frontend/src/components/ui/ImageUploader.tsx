import { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';

interface ImageUploaderProps {
  images: string[];
  onChange: (urls: string[]) => void;
  maxFiles?: number;
}

export function ImageUploader({ images, onChange, maxFiles = 5 }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    setError('');
    const files = Array.from(fileList);

    if (images.length + files.length > maxFiles) {
      setError(`You can upload up to ${maxFiles} product images.`);
      return;
    }

    const validUrls: string[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        setError('Only JPG, PNG, or WebP image files are allowed.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Each image must be smaller than 5 MB.');
        return;
      }
      validUrls.push(URL.createObjectURL(file));
    }

    onChange([...images, ...validUrls]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {images.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className="group relative h-24 w-24 overflow-hidden rounded-lg border border-border bg-subtle"
          >
            <img src={url} alt={`Product preview ${idx + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(images.filter((_, i) => i !== idx))}
              className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-red-600 opacity-0 shadow transition-opacity group-hover:opacity-100"
              aria-label={`Remove image ${idx + 1}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            {idx === 0 && (
              <span className="absolute bottom-1 left-1 rounded bg-primary/85 px-1.5 py-0.5 text-[10px] font-medium text-white">
                Primary
              </span>
            )}
          </div>
        ))}

        {images.length < maxFiles && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border-strong bg-subtle/50 text-xs text-ink-secondary transition-colors hover:border-accent hover:text-ink"
          >
            <ImagePlus className="h-5 w-5" />
            <span>Add Image</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
