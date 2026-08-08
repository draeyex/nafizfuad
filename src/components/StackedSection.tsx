import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Add the dim/scale-out effect on the outgoing section. */
  dim?: boolean;
  id?: string;
  anchor?: string;
};

/**
 * Wraps a page section so it "sticks" while the next section scrolls over it
 * (the layered scroll used on sites like chintasthapatya.com).
 * Sections taller than the viewport fall back to normal flow so no content
 * ever becomes unreachable.
 */
const StackedSection = ({ children, dim, id, anchor }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const [sticky, setSticky] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSticky(el.scrollHeight <= window.innerHeight + 4);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div
      ref={ref}
      id={id}
      data-section-anchor={anchor}
      className={`${sticky ? "section-stack" : ""} ${dim ? "section-stack--dim" : ""}`}
    >
      {children}
    </div>
  );
};

export default StackedSection;
