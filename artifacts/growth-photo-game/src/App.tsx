import React, { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Baby, RefreshCcw, ImagePlus, X, Pencil, Image } from "lucide-react";
import CropModal from "./CropModal";

interface Child {
  id: string;
  name: string;
  babyPhoto: string;
  currentPhoto: string;
}

interface DragState {
  childId: string;
  currentX: number;
  currentY: number;
  active: boolean;
}

interface CropTarget {
  src: string;
  onComplete: (base64: string) => void;
  onCancel: () => void;
}

function shuffleArray<T>(array: T[]): T[] {
  return [...array].sort(() => Math.random() - 0.5);
}

// 파일 → 이미지 data URL (크롭 전 원본)
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [children, setChildren] = useState<Child[]>([]);

  // ── 추가 모달 상태 ───────────────────────────────────
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState("");
  const [addBabyBase64, setAddBabyBase64] = useState<string | null>(null);
  const [addCurrentBase64, setAddCurrentBase64] = useState<string | null>(null);
  const addBabyInputRef = useRef<HTMLInputElement>(null);
  const addCurrentInputRef = useRef<HTMLInputElement>(null);

  // ── 수정 모달 상태 ───────────────────────────────────
  const [editingChild, setEditingChild] = useState<Child | null>(null);
  const [editName, setEditName] = useState("");
  const [editBabyBase64, setEditBabyBase64] = useState<string | null>(null);
  const [editCurrentBase64, setEditCurrentBase64] = useState<string | null>(null);
  const editBabyInputRef = useRef<HTMLInputElement>(null);
  const editCurrentInputRef = useRef<HTMLInputElement>(null);

  // ── 크롭 모달 상태 ───────────────────────────────────
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);

  // ── 게임 상태 ────────────────────────────────────────
  const [pageIndex, setPageIndex] = useState(0);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, "correct" | "wrong" | null>>({});
  const [dragState, setDragState] = useState<DragState | null>(null);

  const pages = useMemo(() => {
    const result: Child[][] = [];
    for (let i = 0; i < children.length; i += 3) {
      result.push(children.slice(i, i + 3));
    }
    return result;
  }, [children]);

  const currentPageChildren = pages[pageIndex] || [];

  const shuffledPhotos = useMemo(() => {
    return shuffleArray(currentPageChildren);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageIndex, children.length]);

  const draggableCurrentPhotos = useMemo(() => {
    return shuffledPhotos.filter(
      (child) => !Object.values(matches).includes(child.id)
    );
  }, [shuffledPhotos, matches]);

  const draggingChild = dragState?.active
    ? children.find((c) => c.id === dragState.childId)
    : null;

  // ── 파일 선택 → 크롭 모달 열기 ──────────────────────
  const openCropFor = useCallback(
    async (file: File, onComplete: (base64: string) => void, inputRef: React.RefObject<HTMLInputElement | null>) => {
      const src = await fileToDataUrl(file);
      setCropTarget({
        src,
        onComplete: (base64) => {
          onComplete(base64);
          setCropTarget(null);
        },
        onCancel: () => {
          setCropTarget(null);
          if (inputRef.current) inputRef.current.value = "";
        },
      });
    },
    []
  );

  // ── 추가 모달 ────────────────────────────────────────
  const resetAddModal = () => {
    setAddName(""); setAddBabyBase64(null); setAddCurrentBase64(null);
    if (addBabyInputRef.current) addBabyInputRef.current.value = "";
    if (addCurrentInputRef.current) addCurrentInputRef.current.value = "";
  };
  const openAddModal = () => { resetAddModal(); setShowAddModal(true); };
  const closeAddModal = () => { resetAddModal(); setShowAddModal(false); };

  const addChild = () => {
    if (!addName.trim() || !addBabyBase64 || !addCurrentBase64) return;
    setChildren((prev) => [...prev, {
      id: `child-${Date.now()}`,
      name: addName.trim(),
      babyPhoto: addBabyBase64,
      currentPhoto: addCurrentBase64,
    }]);
    closeAddModal();
  };

  // ── 수정 모달 ────────────────────────────────────────
  const openEditModal = (child: Child) => {
    setEditingChild(child);
    setEditName(child.name);
    setEditBabyBase64(null);
    setEditCurrentBase64(null);
    if (editBabyInputRef.current) editBabyInputRef.current.value = "";
    if (editCurrentInputRef.current) editCurrentInputRef.current.value = "";
  };

  const closeEditModal = () => {
    setEditingChild(null);
    setEditBabyBase64(null);
    setEditCurrentBase64(null);
    if (editBabyInputRef.current) editBabyInputRef.current.value = "";
    if (editCurrentInputRef.current) editCurrentInputRef.current.value = "";
  };

  const saveEdit = () => {
    if (!editingChild || !editName.trim()) return;
    setChildren((prev) =>
      prev.map((c) =>
        c.id === editingChild.id
          ? {
              ...c,
              name: editName.trim(),
              babyPhoto: editBabyBase64 ?? c.babyPhoto,
              currentPhoto: editCurrentBase64 ?? c.currentPhoto,
            }
          : c
      )
    );
    closeEditModal();
  };

  // ── 게임 로직 ────────────────────────────────────────
  const resetGame = () => {
    setMatches({}); setFeedback({}); setDragState(null); setPageIndex(0);
  };

  const handleDrop = useCallback((targetChildId: string, draggedChildId: string) => {
    if (targetChildId === draggedChildId) {
      setMatches((prev) => ({ ...prev, [targetChildId]: draggedChildId }));
      setFeedback((prev) => ({ ...prev, [targetChildId]: "correct" }));
    } else {
      setFeedback((prev) => ({ ...prev, [targetChildId]: "wrong" }));
    }
    setTimeout(() => {
      setFeedback((prev) => ({ ...prev, [targetChildId]: null }));
    }, 850);
  }, []);

  const getMatchedChild = (targetChildId: string) => {
    const matchedId = matches[targetChildId];
    return children.find((child) => child.id === matchedId);
  };

  const onPointerDown = useCallback((e: React.PointerEvent, childId: string) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({ childId, currentX: e.clientX, currentY: e.clientY, active: true });
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragState?.active) return;
    setDragState((prev) => prev ? { ...prev, currentX: e.clientX, currentY: e.clientY } : prev);
  }, [dragState]);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (!dragState?.active) return;
    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    const dropZone = elements.find((el) => el.getAttribute("data-drop-target"));
    const targetId = dropZone?.getAttribute("data-drop-target");
    if (targetId) handleDrop(targetId, dragState.childId);
    setDragState(null);
  }, [dragState, handleDrop]);

  useEffect(() => {
    const cancel = () => setDragState(null);
    window.addEventListener("pointercancel", cancel);
    return () => window.removeEventListener("pointercancel", cancel);
  }, []);

  const ghostX = dragState ? dragState.currentX - 70 : 0;
  const ghostY = dragState ? dragState.currentY - 52 : 0;

  // ── 공통 사진 업로드 UI ──────────────────────────────
  const PhotoUploadField = ({
    label,
    previewSrc,
    inputRef,
    onFileChange,
    onReselect,
  }: {
    label: string;
    previewSrc: string | null;
    inputRef: React.RefObject<HTMLInputElement | null>;
    onFileChange: (file: File) => void;
    onReselect?: () => void;
  }) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-bold text-stone-700">{label}</label>
      <div className="rounded-xl border-2 border-dashed border-amber-200 bg-amber-50 p-3">
        {previewSrc ? (
          <div className="flex flex-col gap-2">
            <img src={previewSrc} alt="미리보기" draggable={false}
              className="h-28 w-full rounded-lg object-cover" />
            <button
              type="button"
              onClick={() => {
                if (onReselect) onReselect();
                inputRef.current?.click();
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-white border border-stone-200 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50 transition-colors"
            >
              <Image size={13} />다시 선택하기
            </button>
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center gap-2 py-4 cursor-pointer"
            onClick={() => inputRef.current?.click()}
          >
            <Image size={28} className="text-amber-300" />
            <span className="text-sm text-stone-400 font-medium">클릭하여 사진 선택</span>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileChange(file);
          }}
        />
      </div>
    </div>
  );

  // ── 렌더 ──────────────────────────────────────────────
  return (
    <main
      className="min-h-screen bg-amber-50 text-stone-800"
      onPointerMove={dragState?.active ? onPointerMove : undefined}
      onPointerUp={dragState?.active ? onPointerUp : undefined}
      style={{ userSelect: "none" }}
    >
      {/* 드래그 고스트 */}
      {draggingChild && dragState && (
        <div
          style={{ position: "fixed", left: ghostX, top: ghostY, width: 140,
            pointerEvents: "none", zIndex: 9999, opacity: 0.88, transform: "rotate(2deg) scale(1.04)" }}
          className="overflow-hidden rounded-xl bg-amber-100 p-1.5 shadow-2xl"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-white">
            <img src={draggingChild.currentPhoto} alt="" draggable={false} className="h-full w-full object-cover" />
            <div className="absolute bottom-0 left-0 right-0 bg-black/55 py-1 text-center text-sm font-bold text-white">
              {draggingChild.name}
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-4">

        {/* 헤더 */}
        <header className="flex items-center justify-between rounded-2xl bg-white px-6 py-3 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight">무럭무럭 자랐어요</h1>
          <div className="flex gap-2">
            <button onClick={openAddModal}
              style={{ backgroundColor: "#ffd6d6" }}
              className="flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-stone-800 shadow-sm transition-transform hover:scale-105 active:scale-95">
              <ImagePlus size={16} />사진 추가
            </button>
            <button onClick={resetGame}
              style={{ backgroundColor: "#ffadad" }}
              className="flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-stone-800 shadow-sm transition-transform hover:scale-105 active:scale-95">
              <RefreshCcw size={16} />처음부터
            </button>
          </div>
        </header>

        {/* 사진 없을 때 */}
        {children.length === 0 ? (
          <section className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border-4 border-dashed border-amber-200 bg-white p-8 text-center shadow-sm">
            <Baby size={64} className="mb-4 text-amber-400" />
            <h2 className="text-xl font-bold">아직 등록된 사진이 없어요</h2>
            <p className="mt-2 text-stone-500">위의 '사진 추가' 버튼을 눌러 유아 사진을 등록해 주세요.</p>
            <button onClick={openAddModal}
              className="mt-5 flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-base font-bold text-amber-950 shadow-md hover:scale-105 active:scale-95 transition-transform">
              <ImagePlus size={18} />사진 추가하기
            </button>
          </section>
        ) : (
          <>
            {/* 문제 영역 */}
            <section className="flex flex-col gap-2.5">
              {currentPageChildren.map((child) => {
                const matchedChild = getMatchedChild(child.id);
                const currentFeedback = feedback[child.id];
                const isOver = dragState?.active && !matchedChild;

                return (
                  <motion.div
                    key={child.id}
                    animate={
                      currentFeedback === "correct"
                        ? { scale: [1, 1.025, 1], borderColor: "#22c55e" }
                        : currentFeedback === "wrong"
                        ? { x: [0, -10, 10, -8, 8, 0], borderColor: "#ef4444" }
                        : { scale: 1, x: 0, borderColor: "#fde68a" }
                    }
                    transition={{ duration: 0.5 }}
                    className="relative grid grid-cols-2 gap-3 rounded-2xl border-4 border-amber-200 bg-white px-4 py-3 shadow-sm"
                  >
                    <button onClick={() => openEditModal(child)}
                      className="absolute right-3 top-3 flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-bold text-stone-500 hover:bg-amber-100 hover:text-amber-700 transition-colors z-10">
                      <Pencil size={12} />수정
                    </button>

                    {/* 신생아기 사진 */}
                    <div className="aspect-[16/9] overflow-hidden rounded-xl bg-amber-100">
                      <img src={child.babyPhoto} alt="" draggable={false} className="h-full w-full object-cover" />
                    </div>

                    {/* 드롭 영역 */}
                    <div data-drop-target={child.id}
                      className={`aspect-[16/9] overflow-hidden rounded-xl border-4 border-dashed transition-colors ${
                        isOver ? "border-amber-400 bg-amber-50" : "border-stone-200 bg-stone-50"
                      }`}>
                      {matchedChild ? (
                        <div className="relative h-full w-full">
                          <img src={matchedChild.currentPhoto} alt="" draggable={false} className="h-full w-full object-cover" />
                          <div className="pointer-events-none absolute bottom-0 left-0 right-0 bg-black/50 py-1.5 text-center text-base font-bold text-white">
                            {matchedChild.name}
                          </div>
                          {currentFeedback === "correct" && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                              <span className="text-5xl drop-shadow-lg">⭕</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="pointer-events-none flex h-full w-full items-center justify-center text-base font-bold text-stone-400">
                          여기에 놓아요
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </section>

            {/* 하단 현재 사진 목록 */}
            <section className="rounded-2xl bg-white px-5 py-4 shadow-sm">
              <p className="mb-3 text-base font-bold text-stone-700">쑥쑥 자란 우리</p>
              <div className="grid grid-cols-3 gap-3">
                {draggableCurrentPhotos.map((child) => {
                  const isDragging = dragState?.childId === child.id && dragState.active;
                  return (
                    <div key={child.id} onPointerDown={(e) => onPointerDown(e, child.id)}
                      className={`cursor-grab overflow-hidden rounded-2xl bg-amber-100 p-1.5 shadow transition-all duration-150 hover:-translate-y-1 hover:shadow-md active:cursor-grabbing ${
                        isDragging ? "opacity-25 scale-95" : "opacity-100"
                      }`}
                      style={{ touchAction: "none" }}>
                      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-white">
                        <img src={child.currentPhoto} alt="" draggable={false} className="pointer-events-none h-full w-full object-cover" />
                        <div className="pointer-events-none absolute bottom-0 left-0 right-0 bg-black/50 py-1.5 text-center text-sm font-bold text-white">
                          {child.name}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {draggableCurrentPhotos.length === 0 && (
                  <div className="col-span-3 py-4 text-center text-base font-bold text-emerald-600">
                    모두 맞췄어요! 정말 잘했어요! 🎉
                  </div>
                )}
              </div>
            </section>

            {/* 페이지 이동 */}
            <footer className="flex items-center justify-between rounded-2xl bg-white px-5 py-3 shadow-sm">
              <button onClick={() => setPageIndex((prev) => Math.max(prev - 1, 0))}
                disabled={pageIndex === 0}
                className="h-10 rounded-xl bg-stone-200 px-5 text-sm font-bold disabled:opacity-40 hover:bg-stone-300 transition-colors">
                이전
              </button>
              <p className="text-sm font-bold text-stone-600">{pageIndex + 1} / {pages.length} 페이지</p>
              <button onClick={() => setPageIndex((prev) => Math.min(prev + 1, pages.length - 1))}
                disabled={pageIndex >= pages.length - 1}
                className="h-10 rounded-xl bg-amber-400 px-5 text-sm font-bold text-amber-950 disabled:opacity-40 hover:bg-amber-500 transition-colors">
                다음
              </button>
            </footer>
          </>
        )}
      </div>

      {/* ── 사진 추가 모달 ── */}
      <AnimatePresence>
        {showAddModal && !cropTarget && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={closeAddModal} className="fixed inset-0 z-40 bg-black/60" />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 20 }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold text-stone-800">사진 등록하기</h2>
                <button onClick={closeAddModal} className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-500 hover:bg-stone-200 transition-colors">
                  <X size={18} />
                </button>
              </div>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-stone-700">유아 이름</label>
                  <input value={addName} onChange={(e) => setAddName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addChild(); }}
                    placeholder="예: 하늘"
                    className="h-11 rounded-xl border-2 border-amber-200 bg-amber-50 px-3 text-base focus:border-amber-400 focus:outline-none" />
                </div>

                <PhotoUploadField
                  label="신생아기 사진"
                  previewSrc={addBabyBase64}
                  inputRef={addBabyInputRef}
                  onFileChange={(file) =>
                    openCropFor(file, setAddBabyBase64, addBabyInputRef)
                  }
                  onReselect={() => setAddBabyBase64(null)}
                />

                <PhotoUploadField
                  label="현재 사진"
                  previewSrc={addCurrentBase64}
                  inputRef={addCurrentInputRef}
                  onFileChange={(file) =>
                    openCropFor(file, setAddCurrentBase64, addCurrentInputRef)
                  }
                  onReselect={() => setAddCurrentBase64(null)}
                />

                <div className="flex gap-2 pt-1">
                  <button onClick={closeAddModal} className="flex-1 h-11 rounded-xl bg-stone-100 text-sm font-bold text-stone-600 hover:bg-stone-200 transition-colors">닫기</button>
                  <button onClick={addChild}
                    disabled={!addName.trim() || !addBabyBase64 || !addCurrentBase64}
                    className="flex-[2] flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 text-base font-bold text-white disabled:bg-stone-300 hover:bg-emerald-600 transition-colors">
                    <ImagePlus size={18} />추가하기
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── 사진 수정 모달 ── */}
      <AnimatePresence>
        {editingChild && !cropTarget && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={closeEditModal} className="fixed inset-0 z-40 bg-black/60" />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 20 }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold text-stone-800">사진 수정하기</h2>
                <button onClick={closeEditModal} className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-500 hover:bg-stone-200 transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-stone-700">유아 이름</label>
                  <input value={editName} onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); }}
                    className="h-11 rounded-xl border-2 border-amber-200 bg-amber-50 px-3 text-base focus:border-amber-400 focus:outline-none" />
                </div>

                <PhotoUploadField
                  label="신생아기 사진"
                  previewSrc={editBabyBase64 ?? editingChild.babyPhoto}
                  inputRef={editBabyInputRef}
                  onFileChange={(file) =>
                    openCropFor(file, setEditBabyBase64, editBabyInputRef)
                  }
                  onReselect={() => setEditBabyBase64(null)}
                />

                <PhotoUploadField
                  label="현재 사진"
                  previewSrc={editCurrentBase64 ?? editingChild.currentPhoto}
                  inputRef={editCurrentInputRef}
                  onFileChange={(file) =>
                    openCropFor(file, setEditCurrentBase64, editCurrentInputRef)
                  }
                  onReselect={() => setEditCurrentBase64(null)}
                />

                <div className="flex gap-2 pt-1">
                  <button onClick={closeEditModal} className="flex-1 h-11 rounded-xl bg-stone-100 text-sm font-bold text-stone-600 hover:bg-stone-200 transition-colors">닫기</button>
                  <button onClick={saveEdit} disabled={!editName.trim()}
                    className="flex-[2] flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 text-base font-bold text-amber-950 disabled:bg-stone-300 hover:bg-amber-500 transition-colors">
                    <Pencil size={16} />수정 완료
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── 크롭 모달 ── */}
      <AnimatePresence>
        {cropTarget && (
          <CropModal
            imageSrc={cropTarget.src}
            aspect={4 / 3}
            onComplete={cropTarget.onComplete}
            onCancel={cropTarget.onCancel}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
