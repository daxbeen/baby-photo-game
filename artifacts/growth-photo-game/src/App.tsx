import React, { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Baby, RefreshCcw, ImagePlus, X } from "lucide-react";

interface Child {
  id: string;
  name: string;
  babyPhoto: string;
  currentPhoto: string;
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

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [babyFile, setBabyFile] = useState<File | null>(null);
  const [currentFile, setCurrentFile] = useState<File | null>(null);

  const [pageIndex, setPageIndex] = useState(0);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, "correct" | "wrong" | null>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const babyInputRef = useRef<HTMLInputElement>(null);
  const currentInputRef = useRef<HTMLInputElement>(null);

  const pages = useMemo(() => {
    const result: Child[][] = [];
    for (let i = 0; i < children.length; i += 3) {
      result.push(children.slice(i, i + 3));
    }
    return result;
  }, [children]);

  const currentPageChildren = pages[pageIndex] || [];

  const draggableCurrentPhotos = useMemo(() => {
    return shuffleArray(
      currentPageChildren.filter(
        (child) => !Object.values(matches).includes(child.id)
      )
    );
  }, [currentPageChildren, matches]);

  const resetModal = () => {
    setName("");
    setBabyFile(null);
    setCurrentFile(null);
    if (babyInputRef.current) babyInputRef.current.value = "";
    if (currentInputRef.current) currentInputRef.current.value = "";
  };

  const openModal = () => {
    resetModal();
    setShowModal(true);
  };

  const closeModal = () => {
    resetModal();
    setShowModal(false);
  };

  const addChild = () => {
    if (!name.trim() || !babyFile || !currentFile) return;

    const newChild: Child = {
      id: `child-${Date.now()}`,
      name: name.trim(),
      babyPhoto: fileToObjectUrl(babyFile),
      currentPhoto: fileToObjectUrl(currentFile),
    };

    setChildren((prev) => [...prev, newChild]);
    closeModal();
  };

  const resetGame = () => {
    setMatches({});
    setFeedback({});
    setDraggingId(null);
    setPageIndex(0);
  };

  const handleDrop = (targetChildId: string, draggedChildId: string | null) => {
    if (!draggedChildId) return;

    if (targetChildId === draggedChildId) {
      setMatches((prev) => ({ ...prev, [targetChildId]: draggedChildId }));
      setFeedback((prev) => ({ ...prev, [targetChildId]: "correct" }));
    } else {
      setFeedback((prev) => ({ ...prev, [targetChildId]: "wrong" }));
    }

    setTimeout(() => {
      setFeedback((prev) => ({ ...prev, [targetChildId]: null }));
    }, 850);
  };

  const getMatchedChild = (targetChildId: string) => {
    const matchedId = matches[targetChildId];
    return children.find((child) => child.id === matchedId);
  };

  const allCurrentPageMatched = currentPageChildren.every((child) => matches[child.id]);

  return (
    <main className="min-h-screen bg-amber-50 p-4 text-stone-800 md:p-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-5">

        {/* 헤더 */}
        <header className="rounded-3xl bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="mb-1 text-lg font-semibold text-amber-700">
                우리 반 성장 사진 연결 놀이
              </p>
              <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                아기 때의 나와 지금의 나를 찾아요
              </h1>
              <p className="mt-2 text-base text-stone-600 md:text-lg">
                신생아기 사진을 보고 현재 사진을 빈 프레임에 끌어다 놓아요.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={openModal}
                className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 text-lg font-bold text-amber-950 shadow-md active:scale-95"
              >
                <ImagePlus size={22} />
                사진 추가
              </button>
              <button
                onClick={resetGame}
                className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-stone-900 px-5 text-lg font-bold text-white shadow-md active:scale-95"
              >
                <RefreshCcw size={22} />
                처음부터
              </button>
            </div>
          </div>
        </header>

        {/* 사진이 없을 때 */}
        {children.length === 0 ? (
          <section className="flex min-h-[480px] flex-col items-center justify-center rounded-3xl border-4 border-dashed border-amber-200 bg-white p-8 text-center shadow-sm">
            <Baby size={80} className="mb-5 text-amber-400" />
            <h2 className="text-2xl font-bold">아직 등록된 사진이 없어요</h2>
            <p className="mt-2 text-stone-500 text-lg">
              위의 '사진 추가' 버튼을 눌러 유아 사진을 등록해 주세요.
            </p>
            <button
              onClick={openModal}
              className="mt-6 flex items-center gap-2 rounded-2xl bg-amber-400 px-8 py-4 text-xl font-bold text-amber-950 shadow-md active:scale-95"
            >
              <ImagePlus size={24} />
              사진 추가하기
            </button>
          </section>
        ) : (
          <>
            {/* 문제 영역 */}
            <section className="grid gap-4">
              {currentPageChildren.map((child) => {
                const matchedChild = getMatchedChild(child.id);
                const currentFeedback = feedback[child.id];

                return (
                  <motion.div
                    key={child.id}
                    animate={
                      currentFeedback === "correct"
                        ? { scale: [1, 1.035, 1], borderColor: "#22c55e" }
                        : currentFeedback === "wrong"
                        ? { x: [0, -12, 12, -10, 10, 0], borderColor: "#ef4444" }
                        : { scale: 1, x: 0, borderColor: "#fde68a" }
                    }
                    transition={{ duration: 0.55 }}
                    className="grid grid-cols-2 gap-4 rounded-3xl border-4 border-amber-200 bg-white p-4 shadow-sm"
                  >
                    {/* 신생아기 사진 */}
                    <div className="flex flex-col gap-2">
                      <p className="text-center text-lg font-bold">신생아기 사진</p>
                      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-amber-100">
                        <img
                          src={child.babyPhoto}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>

                    {/* 드롭 영역 */}
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const draggedChildId = e.dataTransfer.getData("childId") || draggingId;
                        handleDrop(child.id, draggedChildId);
                      }}
                      className="flex flex-col gap-2 rounded-2xl border-4 border-dashed border-stone-200 bg-stone-50 p-2"
                    >
                      <p className="text-center text-lg font-bold">현재 사진을 놓는 곳</p>
                      {matchedChild ? (
                        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
                          <img
                            src={matchedChild.currentPhoto}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute bottom-0 left-0 right-0 bg-black/55 py-2 text-center text-2xl font-bold text-white">
                            {matchedChild.name}
                          </div>
                          {currentFeedback === "correct" && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-6xl drop-shadow-lg">⭕</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-white text-xl font-bold text-stone-400">
                          여기에 놓아요
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </section>

            {/* 드래그 사진 */}
            <section className="rounded-3xl bg-white p-4 shadow-sm">
              <p className="mb-3 text-xl font-bold">끌어다 놓을 현재 사진</p>
              <div className="grid grid-cols-3 gap-3">
                {draggableCurrentPhotos.map((child) => (
                  <motion.div
                    key={child.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("childId", child.id);
                      setDraggingId(child.id);
                    }}
                    onDragEnd={() => setDraggingId(null)}
                    whileTap={{ scale: 0.96 }}
                    className="cursor-grab overflow-hidden rounded-3xl bg-amber-100 p-2 shadow-md active:cursor-grabbing"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
                      <img
                        src={child.currentPhoto}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-black/55 py-2 text-center text-2xl font-bold text-white">
                        {child.name}
                      </div>
                    </div>
                  </motion.div>
                ))}
                {draggableCurrentPhotos.length === 0 && (
                  <div className="col-span-3 py-6 text-center text-xl font-bold text-emerald-600">
                    모두 맞췄어요! 정말 잘했어요! 🎉
                  </div>
                )}
              </div>
            </section>

            {/* 페이지 이동 */}
            <footer className="flex items-center justify-between rounded-3xl bg-white p-4 shadow-sm">
              <button
                onClick={() => setPageIndex((prev) => Math.max(prev - 1, 0))}
                disabled={pageIndex === 0}
                className="min-h-14 rounded-2xl bg-stone-200 px-6 text-lg font-bold disabled:opacity-40"
              >
                이전
              </button>
              <p className="text-lg font-bold">
                {pageIndex + 1} / {pages.length} 페이지
              </p>
              <button
                onClick={() =>
                  setPageIndex((prev) => Math.min(prev + 1, pages.length - 1))
                }
                disabled={pageIndex >= pages.length - 1 || !allCurrentPageMatched}
                className="min-h-14 rounded-2xl bg-amber-400 px-6 text-lg font-bold text-amber-950 disabled:opacity-40"
              >
                다음
              </button>
            </footer>
          </>
        )}
      </div>

      {/* 사진 추가 모달 */}
      <AnimatePresence>
        {showModal && (
          <>
            {/* 오버레이 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="fixed inset-0 z-40 bg-black/60"
            />

            {/* 모달 */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 24 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-lg -translate-y-1/2 rounded-3xl bg-white p-6 shadow-2xl md:inset-x-auto md:w-full"
            >
              {/* 모달 헤더 */}
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-stone-800">사진 등록하기</h2>
                <button
                  onClick={closeModal}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-stone-100 text-stone-500 hover:bg-stone-200"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="flex flex-col gap-4">
                {/* 이름 */}
                <div className="flex flex-col gap-2">
                  <label className="text-lg font-bold text-stone-700">유아 이름</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addChild(); }}
                    placeholder="예: 하늘"
                    className="min-h-14 rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 text-xl focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {/* 신생아기 사진 */}
                <div className="flex flex-col gap-2">
                  <label className="text-lg font-bold text-stone-700">신생아기 사진</label>
                  <div className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50 p-3">
                    <input
                      ref={babyInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => setBabyFile(e.target.files?.[0] || null)}
                      className="text-base"
                    />
                    {babyFile && (
                      <img
                        src={fileToObjectUrl(babyFile)}
                        alt="미리보기"
                        className="h-28 w-full rounded-xl object-cover"
                      />
                    )}
                  </div>
                </div>

                {/* 현재 사진 */}
                <div className="flex flex-col gap-2">
                  <label className="text-lg font-bold text-stone-700">현재 사진</label>
                  <div className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50 p-3">
                    <input
                      ref={currentInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCurrentFile(e.target.files?.[0] || null)}
                      className="text-base"
                    />
                    {currentFile && (
                      <img
                        src={fileToObjectUrl(currentFile)}
                        alt="미리보기"
                        className="h-28 w-full rounded-xl object-cover"
                      />
                    )}
                  </div>
                </div>

                {/* 버튼 영역 */}
                <div className="mt-2 flex gap-3">
                  <button
                    onClick={closeModal}
                    className="flex-1 min-h-14 rounded-2xl bg-stone-100 text-lg font-bold text-stone-600"
                  >
                    닫기
                  </button>
                  <button
                    onClick={addChild}
                    disabled={!name.trim() || !babyFile || !currentFile}
                    className="flex-[2] flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-xl font-bold text-white disabled:bg-stone-300"
                  >
                    <ImagePlus size={22} />
                    추가하기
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
