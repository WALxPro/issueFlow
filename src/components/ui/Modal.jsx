"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
} from "react";

import { FiX } from "react-icons/fi";

const ModalContext = createContext(null);

const sizeClasses = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

function useModalContext() {
  const context = useContext(ModalContext);

  if (!context) {
    throw new Error(
      "Modal compound components must be used inside Modal"
    );
  }

  return context;
}

// ========================================
// ROOT MODAL
// ========================================

function Modal({
  open,
  onClose,
  children,
  size = "md",
  dismissible = true,
}) {
  const dialogRef = useRef(null);

  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open]);

  function requestClose() {
    if (dismissible) {
      onClose();
    }
  }

  function handleCancel(event) {
    event.preventDefault();

    requestClose();
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      requestClose();
    }
  }

  return (
    <ModalContext.Provider
      value={{
        titleId,
        dismissible,
        requestClose,
      }}
    >
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-modal="true"
        onCancel={handleCancel}
        onClick={handleBackdropClick}
        className={`
          fixed inset-0 m-auto
          max-h-[calc(100dvh-2rem)]
          w-[calc(100%-2rem)]
          overflow-y-auto
          rounded-panel
          border border-border
          bg-surface p-0
          text-text-primary
          shadow-xl
          backdrop:bg-black/50
          ${sizeClasses[size] ?? sizeClasses.md}
        `}
      >
        <div className="flex flex-col">
          {children}
        </div>
      </dialog>
    </ModalContext.Provider>
  );
}

// ========================================
// HEADER
// ========================================

function ModalHeader({ children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
      {children}
    </div>
  );
}

// ========================================
// TITLE
// ========================================

function ModalTitle({ children }) {
  const { titleId } = useModalContext();

  return (
    <h2
      id={titleId}
      className="text-component-title text-text-primary"
    >
      {children}
    </h2>
  );
}

// ========================================
// BODY
// ========================================

function ModalBody({ children }) {
  return (
    <div className="px-5 py-5 sm:px-6">
      {children}
    </div>
  );
}

// ========================================
// FOOTER
// ========================================

function ModalFooter({ children }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-5 py-4 sm:px-6">
      {children}
    </div>
  );
}

// ========================================
// CLOSE BUTTON
// ========================================

function ModalClose() {
  const {
    dismissible,
    requestClose,
  } = useModalContext();

  return (
    <button
      type="button"
      aria-label="Close modal"
      disabled={!dismissible}
      onClick={requestClose}
      className="
        inline-flex size-8 shrink-0
        items-center justify-center
        rounded-control
        text-text-secondary
        transition-colors
        hover:bg-surface-secondary
        hover:text-text-primary
        disabled:cursor-not-allowed
        disabled:opacity-50
      "
    >
      <FiX
        size={20}
        aria-hidden="true"
      />
    </button>
  );
}

// ========================================
// COMPOUND COMPONENTS
// ========================================

Modal.Header = ModalHeader;
Modal.Title = ModalTitle;
Modal.Body = ModalBody;
Modal.Footer = ModalFooter;
Modal.Close = ModalClose;

export default Modal;