import { useEffect, useRef } from "react";
import {
  X,
  AlertCircle,
  LoaderCircle,
  Utensils,
  TrainFront,
  BedDouble,
  Sparkles,
  ShoppingBag,
  Ellipsis,
} from "lucide-react";
export function Modal({ title, children, onClose, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "modal-wide" : ""}`}
      aria-labelledby="modal-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-inner">
        <div className="modal-heading">
          <h2 id="modal-title">{title}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Закрыть"
            onClick={onClose}
          >
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export const ErrorMessage = ({ children }) =>
  children ? (
    <div className="error-message" role="alert">
      <AlertCircle size={18} />
      <span>{children}</span>
    </div>
  ) : null;
export const Loading = ({ children = "Загружаем…" }) => (
  <span className="loading" role="status">
    <LoaderCircle className="spin" size={18} />
    {children}
  </span>
);
export function Progress({ percent }) {
  return (
    <div
      className={`progress ${percent > 100 ? "over" : ""}`}
      role="progressbar"
      aria-label="Израсходовано бюджета"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, percent)}
      aria-valuetext={`${percent}%`}
    >
      <span style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
  );
}
const categoryIcons = {
  food: Utensils,
  transport: TrainFront,
  stay: BedDouble,
  fun: Sparkles,
  shopping: ShoppingBag,
  other: Ellipsis,
};
export function CategoryIcon({ category, size = 19 }) {
  const Icon = categoryIcons[category] || Ellipsis;
  return <Icon size={size} />;
}
export function Flag({ code }) {
  return (
    <img
      className="flag"
      src={`https://flagcdn.com/w80/${code.toLowerCase()}.png`}
      alt=""
      loading="lazy"
      onError={(e) => {
        e.currentTarget.style.visibility = "hidden";
      }}
    />
  );
}
