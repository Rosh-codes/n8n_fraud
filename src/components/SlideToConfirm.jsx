import { useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";

const HANDLE_SIZE = 54;

export default function SlideToConfirm({ label, loadingLabel, disabled, loading, onComplete }) {
  const trackRef = useRef(null);
  const draggingRef = useRef(false);
  const [progress, setProgress] = useState(0);

  const maxOffset = useMemo(() => {
    if (!trackRef.current) {
      return 1;
    }
    return Math.max(trackRef.current.clientWidth - HANDLE_SIZE - 6, 1);
  }, [trackRef.current]);

  const resetSlider = () => {
    draggingRef.current = false;
    setProgress(0);
  };

  const completeSlider = () => {
    draggingRef.current = false;
    setProgress(1);
    onComplete();
    globalThis.setTimeout(() => {
      setProgress(0);
    }, 220);
  };

  const updateProgressFromPointer = (clientX) => {
    if (!trackRef.current) {
      return;
    }

    const bounds = trackRef.current.getBoundingClientRect();
    const rawOffset = clientX - bounds.left - HANDLE_SIZE / 2;
    const clampedOffset = Math.max(0, Math.min(rawOffset, maxOffset));
    setProgress(clampedOffset / maxOffset);
  };

  const onPointerDown = (event) => {
    if (disabled || loading) {
      return;
    }

    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateProgressFromPointer(event.clientX);
  };

  const onPointerMove = (event) => {
    if (!draggingRef.current || disabled || loading) {
      return;
    }
    updateProgressFromPointer(event.clientX);
  };

  const onPointerUp = () => {
    if (!draggingRef.current) {
      return;
    }

    if (progress >= 0.92) {
      completeSlider();
      return;
    }

    resetSlider();
  };

  return (
    <div
      ref={trackRef}
      className={`slide-track ${disabled || loading ? "is-disabled" : ""}`}
      role="button"
      tabIndex={disabled || loading ? -1 : 0}
      aria-label={loading ? loadingLabel : label}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={resetSlider}
      onKeyDown={(event) => {
        if ((event.key === "Enter" || event.key === " ") && !disabled && !loading) {
          event.preventDefault();
          onComplete();
        }
      }}
    >
      <span className="slide-label">{loading ? loadingLabel : label}</span>
      <button
        type="button"
        className="slide-handle"
        style={{ transform: `translateX(${progress * maxOffset}px)` }}
        disabled={disabled || loading}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        ›
      </button>
    </div>
  );
}

SlideToConfirm.propTypes = {
  label: PropTypes.string.isRequired,
  loadingLabel: PropTypes.string.isRequired,
  disabled: PropTypes.bool,
  loading: PropTypes.bool,
  onComplete: PropTypes.func.isRequired
};

SlideToConfirm.defaultProps = {
  disabled: false,
  loading: false
};
