import { memo, useRef, useCallback, useEffect } from "react";

const PAN_SPEED = 3;

const NavigationControls = memo(function NavigationControls({ onPan }) {
  const joystickRef = useRef(null);
  const knobRef = useRef(null);
  const isDragging = useRef(false);
  const panInterval = useRef(null);
  const panDirection = useRef({ dx: 0, dy: 0 });

  const startPan = useCallback(() => {
    if (panInterval.current) return;
    panInterval.current = setInterval(() => {
      const { dx, dy } = panDirection.current;
      if (dx !== 0 || dy !== 0) {
        onPan(dx * PAN_SPEED, dy * PAN_SPEED);
      }
    }, 16);
  }, [onPan]);

  const stopPan = useCallback(() => {
    if (panInterval.current) {
      clearInterval(panInterval.current);
      panInterval.current = null;
    }
    panDirection.current = { dx: 0, dy: 0 };
    if (knobRef.current) {
      knobRef.current.style.transform = "translate(0px, 0px)";
    }
  }, []);

  const handleMove = useCallback(
    (clientX, clientY) => {
      const joy = joystickRef.current;
      if (!joy) return;

      const rect = joy.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const knobRadius = knobRef.current ? knobRef.current.offsetWidth / 2 : 22.5;
      const maxDist = Math.max(10, rect.width / 2 - knobRadius - 4);

      let dx = clientX - centerX;
      let dy = clientY - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }

      if (knobRef.current) {
        knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
      }

      // Normalize direction
      panDirection.current = {
        dx: dx / maxDist,
        dy: dy / maxDist,
      };
    },
    []
  );

  useEffect(() => {
    const joy = joystickRef.current;
    if (!joy) return;

    const onMouseDown = (e) => {
      e.preventDefault();
      isDragging.current = true;
      handleMove(e.clientX, e.clientY);
      startPan();
    };

    const onMouseMove = (e) => {
      if (!isDragging.current) return;
      handleMove(e.clientX, e.clientY);
    };

    const onMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        stopPan();
      }
    };

    const onTouchStart = (e) => {
      e.preventDefault();
      isDragging.current = true;
      const t = e.touches[0];
      handleMove(t.clientX, t.clientY);
      startPan();
    };

    const onTouchMove = (e) => {
      if (!isDragging.current) return;
      e.preventDefault();
      const t = e.touches[0];
      handleMove(t.clientX, t.clientY);
    };

    const onTouchEnd = () => {
      if (isDragging.current) {
        isDragging.current = false;
        stopPan();
      }
    };

    joy.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    joy.addEventListener("touchstart", onTouchStart, { passive: false });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      joy.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      joy.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      stopPan();
    };
  }, [handleMove, startPan, stopPan]);

  return (
    <div className="nav-controls">
      <div ref={joystickRef} className="nav-joystick">
        <div ref={knobRef} className="nav-joystick-knob" />
      </div>
    </div>
  );
});

export default NavigationControls;
