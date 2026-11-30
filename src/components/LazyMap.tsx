import { lazy, Suspense, useEffect, useRef, useState } from "react";

const TravelMap = lazy(() => import("./TravelMap"));

export default function LazyMap(props: any) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShow(true);
          io.disconnect();
        }
      },
      { rootMargin: "240px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const h = props.height || 400;
  return (
    <div ref={ref} style={{ minHeight: h }} className="overflow-hidden rounded-[1.35rem]">
      {show ? (
        <Suspense fallback={<div className="skeleton" style={{ height: h }} aria-label="Загрузка карты" />}>
          <TravelMap {...props} />
        </Suspense>
      ) : (
        <div className="skeleton" style={{ height: h }} aria-hidden="true" />
      )}
    </div>
  );
}
