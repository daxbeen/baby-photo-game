import React, { useState, useCallback } from "react";
import Cropper, { Area } from "react-easy-crop";
import { motion } from "framer-motion";
import { X, Check, RotateCcw } from "lucide-react";

interface CropModalProps {
  imageSrc: string;
  onComplete: (croppedBase64: string) => void;
  onCancel: () => void;
  aspect?: number;
}

async function getCroppedImg(imageSrc: string, pixelCrop: Area): Promise<string> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = reject;
    image.src = imageSrc;
  });

  const canvas = document.createElement("canvas");
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(
    image,
    pixelCrop.x, pixelCrop.y,
    pixelCrop.width, pixelCrop.height,
    0, 0,
    pixelCrop.width, pixelCrop.height
  );
  return canvas.toDataURL("image/jpeg", 0.92);
}

export default function CropModal({ imageSrc, onComplete, onCancel, aspect = 4 / 3 }: CropModalProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [loading, setLoading] = useState(false);

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleComplete = async () => {
    if (!croppedAreaPixels) return;
    setLoading(true);
    try {
      const result = await getCroppedImg(imageSrc, croppedAreaPixels);
      onComplete(result);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* 오버레이 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] bg-black/75"
      />

      {/* 크롭 모달 */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="fixed left-1/2 top-1/2 z-[70] w-full max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl"
      >
        {/* 헤더 */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-stone-800">사진 영역 조정</h3>
            <p className="text-xs text-stone-500 mt-0.5">드래그로 이동, 스크롤로 확대/축소</p>
          </div>
          <button
            onClick={onCancel}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-500 hover:bg-stone-200 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* 크롭 영역 */}
        <div className="relative h-72 w-full overflow-hidden rounded-xl bg-stone-900">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            showGrid={true}
            style={{
              containerStyle: { borderRadius: "0.75rem" },
              cropAreaStyle: {
                border: "2px solid #fbbf24",
                borderRadius: "0.5rem",
              },
            }}
          />
        </div>

        {/* 줌 슬라이더 */}
        <div className="mt-4 flex items-center gap-3">
          <span className="text-xs font-bold text-stone-500 w-6 text-center">－</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-amber-400 cursor-pointer"
          />
          <span className="text-xs font-bold text-stone-500 w-6 text-center">＋</span>
        </div>

        {/* 버튼 */}
        <div className="mt-4 flex gap-2">
          <button
            onClick={onCancel}
            className="flex flex-1 items-center justify-center gap-1.5 h-11 rounded-xl bg-stone-100 text-sm font-bold text-stone-600 hover:bg-stone-200 transition-colors"
          >
            <RotateCcw size={15} />
            다시 선택
          </button>
          <button
            onClick={handleComplete}
            disabled={loading}
            className="flex flex-[2] items-center justify-center gap-2 h-11 rounded-xl bg-amber-400 text-base font-bold text-amber-950 hover:bg-amber-500 transition-colors disabled:opacity-60"
          >
            <Check size={18} />
            {loading ? "처리 중..." : "이 영역으로 사용하기"}
          </button>
        </div>
      </motion.div>
    </>
  );
}
