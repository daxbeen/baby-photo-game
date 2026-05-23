import React, { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Baby, RefreshCcw, ImagePlus, X, Pencil } from "lucide-react";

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

function shuffleArray<T>(array: T[]): T[] {
  return [...array].sort(() => Math.random() - 0.5);
}

function fileToObjectUrl(file: File | null): string {
  if (!file) return "";
  return URL.createObjectURL(file);
}

export default function App() {
  const [children, setChildren] = useState<Child[]>([]);

  // 추가 모달
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [babyFile, setBabyFile] = useState<File | null>(null);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const babyInputRef = useRef<HTMLInputElement>(null);
  const currentInputRef = useRef<HTMLInputElement>(null);

  // 수정 모달
  const [editingChild, setEditingChild] = useState<Child | null>(null);
  const [editName, setEditName] = useState("");
  const [editBabyFile, setEditBabyFile] = useState<File | null>(null);
  const [editCurrentFile, setEditCurrentFile] = useState<File | null>(null);
  const editBabyInputRef = useRef<HTMLInputElement>(null);
  const editCurrentInputRef = useRef<HTMLInputElement>(null);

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

  // ── 추가 모달 ──────────────────────────────────────────
  const resetAddModal = () => {
    setName(""); setBabyFile(null); setCurrentFile(null);
    if (babyInputRef.current) babyInputRef.current.value = "";
    if (currentInputRef.current) currentInputRef.current.value = "";
  };
  const openModal = () => { resetAddModal(); setShowModal(true); };
  const closeModal = () => { resetAddModal(); setShowModal(false); };

  const addChild = () => {
    if (!name.trim() || !babyFile || !currentFile) return;
    setChildren((prev) => [...prev, {
      id: `child-${Date.now()}`,
      name: name.trim(),
      babyPhoto: fileToObjectUrl(babyFile),
      currentPhoto: fileToObjectUrl(currentFile),
    }]);
    closeModal();
  };

  // ── 수정 모달 ──────────────────────────────────────────
  const openEditModal = (child: Child) => {
    setEditingChild(child);
    setEditName(child.name);
    setEditBabyFile(null);
    setEditCurrentFile(null);
    if (editBabyInputRef.current) editBabyInputRef.current.value = "";
    if (editCurrentInputRef.current) editCurrentInputRef.current.value = "";
  };

  const closeEditModal = () => {
    setEditingChild(null);
    setEditBabyFile(null);
    setEditCurrentFile(null);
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
              babyPhoto: editBabyFile ? fileToObjectUrl(editBabyFile) : c.babyPhoto,
              currentPhoto: editCurrentFile ? fileToObjectUrl(editCurrentFile) : c.currentPhoto,
            }
          : c
      )
    );
    closeEditModal();
  };

  // ── 게임 로직 ──────────────────────────────────────────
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
    setDragState((prev) =>
      prev ? { ...prev, currentX: e.clientX, currentY: e.clientY } : prev
    );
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

  // ── 렌더 ───────────────────────────────────────────────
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
          style={{
            position: "fixed", left: ghostX, top: ghostY, width: 140,
            pointerEvents: "none", zIndex: 9999, opacity: 0.88,
            transform: "rotate(2deg) scale(1.04)",
          }}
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
            <button
              onClick={openModal}
              style={{ backgroundColor: "#ffd6d6" }}
              className="flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-stone-800 shadow-sm transition-transform hover:scale-105 active:scale-95"
            >
              <ImagePlus size={16} />사진 추가
            </button>
            <button
              onClick={resetGame}
              style={{ backgroundColor: "#ffadad" }}
              className="flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-stone-800 shadow-sm transition-transform hover:scale-105 active:scale-95"
            >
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
            <button
              onClick={openModal}
              className="mt-5 flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-base font-bold text-amber-950 shadow-md hover:scale-105 active:scale-95 transition-transform"
            >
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
                    {/* 수정 버튼 */}
                    <button
                      onClick={() => openEditModal(child)}
                      className="absolute right-3 top-3 flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-bold text-stone-500 hover:bg-amber-100 hover:text-amber-700 transition-colors z-10"
                      title="수정"
                    >
                      <Pencil size={12} />수정
                    </button>

                    {/* 신생아기 사진 */}
                    <div className="aspect-[16/9] overflow-hidden rounded-xl bg-amber-100">
                      <img src={child.babyPhoto} alt="" draggable={false} className="h-full w-full object-cover" />
                    </div>

                    {/* 드롭 영역 */}
                    <div
                      data-drop-target={child.id}
                      className={`aspect-[16/9] overflow-hidden rounded-xl border-4 border-dashed transition-colors ${
                        isOver ? "border-amber-400 bg-amber-50" : "border-stone-200 bg-stone-50"
                      }`}
                    >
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
                    <div
                      key={child.id}
                      onPointerDown={(e) => onPointerDown(e, child.id)}
                      className={`cursor-grab overflow-hidden rounded-2xl bg-amber-100 p-1.5 shadow transition-all duration-150 hover:-translate-y-1 hover:shadow-md active:cursor-grabbing ${
                        isDragging ? "opacity-25 scale-95" : "opacity-100"
                      }`}
                      style={{ touchAction: "none" }}
                    >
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
              <button
                onClick={() => setPageIndex((prev) => Math.max(prev - 1, 0))}
                disabled={pageIndex === 0}
                className="h-10 rounded-xl bg-stone-200 px-5 text-sm font-bold disabled:opacity-40 hover:bg-stone-300 transition-colors"
              >
                이전
              </button>
              <p className="text-sm font-bold text-stone-600">{pageIndex + 1} / {pages.length} 페이지</p>
              <button
                onClick={() => setPageIndex((prev) => Math.min(prev + 1, pages.length - 1))}
                disabled={pageIndex >= pages.length - 1}
                className="h-10 rounded-xl bg-amber-400 px-5 text-sm font-bold text-amber-950 disabled:opacity-40 hover:bg-amber-500 transition-colors"
              >
                다음
              </button>
            </footer>
          </>
        )}
      </div>

      {/* ── 사진 추가 모달 ── */}
      <AnimatePresence>
        {showModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={closeModal} className="fixed inset-0 z-40 bg-black/60" />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 20 }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold text-stone-800">사진 등록하기</h2>
                <button onClick={closeModal} className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-500 hover:bg-stone-200 transition-colors">
                  <X size={18} />
                </button>
              </div>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-stone-700">유아 이름</label>
                  <input value={name} onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addChild(); }}
                    placeholder="예: 하늘"
                    className="h-11 rounded-xl border-2 border-amber-200 bg-amber-50 px-3 text-base focus:border-amber-400 focus:outline-none" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-stone-700">신생아기 사진</label>
                  <div className="flex flex-col gap-2 rounded-xl border-2 border-dashed border-amber-200 bg-amber-50 p-3">
                    <input ref={babyInputRef} type="file" accept="image/*"
                      onChange={(e) => setBabyFile(e.target.files?.[0] || null)} className="text-sm" />
                    {babyFile && <img src={fileToObjectUrl(babyFile)} alt="미리보기" draggable={false} className="h-24 w-full rounded-lg object-cover" />}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-stone-700">현재 사진</label>
                  <div className="flex flex-col gap-2 rounded-xl border-2 border-dashed border-amber-200 bg-amber-50 p-3">
                    <input ref={currentInputRef} type="file" accept="image/*"
                      onChange={(e) => setCurrentFile(e.target.files?.[0] || null)} className="text-sm" />
                    {currentFile && <img src={fileToObjectUrl(currentFile)} alt="미리보기" draggable={false} className="h-24 w-full rounded-lg object-cover" />}
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button onClick={closeModal} className="flex-1 h-11 rounded-xl bg-stone-100 text-sm font-bold text-stone-600 hover:bg-stone-200 transition-colors">닫기</button>
                  <button onClick={addChild} disabled={!name.trim() || !babyFile || !currentFile}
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
        {editingChild && (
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
                {/* 이름 */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-stone-700">유아 이름</label>
                  <input value={editName} onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); }}
                    className="h-11 rounded-xl border-2 border-amber-200 bg-amber-50 px-3 text-base focus:border-amber-400 focus:outline-none" />
                </div>

                {/* 신생아기 사진 */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-stone-700">신생아기 사진</label>
                  <div className="flex flex-col gap-2 rounded-xl border-2 border-dashed border-amber-200 bg-amber-50 p-3">
                    {/* 현재 사진 미리보기 */}
                    <div className="flex items-center gap-2">
                      <img
                        src={editBabyFile ? fileToObjectUrl(editBabyFile) : editingChild.babyPhoto}
                        alt="신생아기 사진"
                        draggable={false}
                        className="h-20 w-28 rounded-lg object-cover flex-shrink-0"
                      />
                      <span className="text-xs text-stone-400">
                        {editBabyFile ? "새 사진 선택됨" : "현재 사진"}
                      </span>
                    </div>
                    <input ref={editBabyInputRef} type="file" accept="image/*"
                      onChange={(e) => setEditBabyFile(e.target.files?.[0] || null)}
                      className="text-sm" />
                  </div>
                </div>

                {/* 현재 사진 */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-stone-700">현재 사진</label>
                  <div className="flex flex-col gap-2 rounded-xl border-2 border-dashed border-amber-200 bg-amber-50 p-3">
                    <div className="flex items-center gap-2">
                      <img
                        src={editCurrentFile ? fileToObjectUrl(editCurrentFile) : editingChild.currentPhoto}
                        alt="현재 사진"
                        draggable={false}
                        className="h-20 w-28 rounded-lg object-cover flex-shrink-0"
                      />
                      <span className="text-xs text-stone-400">
                        {editCurrentFile ? "새 사진 선택됨" : "현재 사진"}
                      </span>
                    </div>
                    <input ref={editCurrentInputRef} type="file" accept="image/*"
                      onChange={(e) => setEditCurrentFile(e.target.files?.[0] || null)}
                      className="text-sm" />
                  </div>
                </div>

                {/* 버튼 */}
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
    </main>
  );
}
