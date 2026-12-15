import {
  FiAlertCircle,
  FiCheckCircle,
  FiInfo,
} from "react-icons/fi";

const variants = {
  error: {
    styles: "border-danger/20 bg-danger-bg text-danger",
    icon: FiAlertCircle,
  },
  success: {
    styles: "border-success/20 bg-success-bg text-success",
    icon: FiCheckCircle,
  },
  info: {
    styles: "border-info/20 bg-info-bg text-info",
    icon: FiInfo,
  },
};

export default function Alert({
  children,
  variant = "error",
}) {
  const { styles, icon: Icon } = variants[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-control border p-3 text-sm ${styles}`}
    >
      <Icon
        size={18}
        aria-hidden="true"
        className="mt-0.5 shrink-0"
      />

      <div>{children}</div>
    </div>
  );
}