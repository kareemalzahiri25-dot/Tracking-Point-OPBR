import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

interface UsePhotoEditorParams {
  currentPhoto: string | null;
  onClose: () => void;
  onSavePhoto: (photoDataUrl: string) => Promise<void> | void;
}

function getEffectiveDims(img: HTMLImageElement, rot: number) {
  return rot % 180 === 0
    ? { w: img.naturalWidth, h: img.naturalHeight }
    : { w: img.naturalHeight, h: img.naturalWidth };
}

function clampOffset(
  offset: { x: number; y: number },
  img: HTMLImageElement,
  rot: number,
  zoom: number,
  size: number,
) {
  const eff = getEffectiveDims(img, rot);
  const scale = (size / Math.min(eff.w, eff.h)) * zoom;
  const maxX = Math.max(0, (eff.w * scale - size) / 2);
  const maxY = Math.max(0, (eff.h * scale - size) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("load"));
    img.src = src;
  });
}

export function usePhotoEditorController({
  currentPhoto,
  onClose,
  onSavePhoto,
}: UsePhotoEditorParams) {
  const [view, setView] = useState<"menu" | "crop" | "library">("menu");
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState(320);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const cropRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<string[]>([]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{
    dist: number;
    zoom: number;
    midX: number;
    midY: number;
  } | null>(null);

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => trigger?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  useEffect(() => {
    if (view !== "crop") return;
    const el = cropRef.current;
    if (!el) return;
    const measure = () => setSize(el.clientWidth || 320);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);

  const startCrop = (img: HTMLImageElement) => {
    setSource(img);
    setRotation(0);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError("");
    setConfirmRemove(false);
    setView("crop");
  };

  const onFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("File itu bukan gambar. Pilih foto JPG atau PNG.");
      return;
    }
    if (file.size > 25_000_000) {
      setError("Foto terlalu besar (maks 25 MB). Pilih foto lain.");
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrls.current.push(url);
    try {
      startCrop(await loadImage(url));
    } catch {
      setError("Foto tidak bisa dibaca. Coba foto JPG atau PNG lain.");
    }
  };

  const recropCurrent = async () => {
    if (!currentPhoto) return;
    setBusy(true);
    setError("");
    try {
      let src = currentPhoto;
      if (/^https?:\/\//.test(currentPhoto)) {
        const res = await fetch(currentPhoto);
        if (res.ok) {
          src = URL.createObjectURL(await res.blob());
          objectUrls.current.push(src);
        }
      }
      startCrop(await loadImage(src));
    } catch {
      setError(
        "Foto yang sedang dipakai tidak bisa dipotong ulang. Pilih foto baru dari galeri.",
      );
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (fn: () => Promise<void> | void) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      onClose();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal menyimpan foto. Coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  };

  const saveCrop = () =>
    runAction(async () => {
      if (!source) return;
      const out = 450;
      const canvas = document.createElement("canvas");
      canvas.width = out;
      canvas.height = out;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Editor foto tidak didukung browser ini.");
      const eff = getEffectiveDims(source, rotation);
      const scale = (size / Math.min(eff.w, eff.h)) * zoom;
      const k = out / size;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, out, out);
      ctx.translate(out / 2 + offset.x * k, out / 2 + offset.y * k);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(scale * k, scale * k);
      ctx.drawImage(
        source,
        -source.naturalWidth / 2,
        -source.naturalHeight / 2,
      );
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      if (!dataUrl || !dataUrl.startsWith("data:image/")) {
        throw new Error(
          "Foto ini tidak bisa dipotong ulang. Pilih foto baru dari galeri.",
        );
      }
      await onSavePhoto(dataUrl);
    });

  const applyZoom = (nextValue: number) => {
    const next = Math.min(4, Math.max(1, nextValue));
    setZoom(next);
    if (source) setOffset((o) => clampOffset(o, source, rotation, next, size));
  };

  const rotate = () => {
    const next = (rotation + 90) % 360;
    setRotation(next);
    if (source) setOffset((o) => clampOffset(o, source, next, zoom, size));
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      if (a && b) {
        pinch.current = {
          dist: Math.hypot(a.x - b.x, a.y - b.y),
          zoom,
          midX: (a.x + b.x) / 2,
          midY: (a.y + b.y) / 2,
        };
      }
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !source) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const nextZoom = Math.min(
        4,
        Math.max(
          1,
          pinch.current.zoom * (dist / Math.max(1, pinch.current.dist)),
        ),
      );
      const dx = midX - pinch.current.midX;
      const dy = midY - pinch.current.midY;
      pinch.current = { ...pinch.current, midX, midY };
      setZoom(nextZoom);
      setOffset((o) =>
        clampOffset(
          { x: o.x + dx, y: o.y + dy },
          source,
          rotation,
          nextZoom,
          size,
        ),
      );
    } else if (pointers.current.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      setOffset((o) =>
        clampOffset(
          { x: o.x + dx, y: o.y + dy },
          source,
          rotation,
          zoom,
          size,
        ),
      );
    }
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const eff = source ? getEffectiveDims(source, rotation) : null;
  const displayScale =
    source && eff ? (size / Math.min(eff.w, eff.h)) * zoom : 1;

  return {
    view,
    setView,
    source,
    rotation,
    zoom,
    offset,
    displayScale,
    error,
    busy,
    confirmRemove,
    setConfirmRemove,
    cropRef,
    closeRef,
    galleryRef,
    cameraRef,
    onFileSelected,
    recropCurrent,
    runAction,
    saveCrop,
    applyZoom,
    rotate,
    onPointerDown,
    onPointerMove,
    onPointerEnd,
  };
}
