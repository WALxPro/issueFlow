"use client";

import { useState } from "react";

import { FiPlus } from "react-icons/fi";

import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";

import CreateIssueForm from "@/features/issues/components/CreateIssueForm";

export default function CreateIssueDialog() {
  const [isOpen, setIsOpen] = useState(false);

  const [isCreated, setIsCreated] = useState(false);

  function handleOpen() {
    setIsCreated(false);
    setIsOpen(true);
  }

  function handleClose() {
    setIsOpen(false);
  }

  function handleSuccess() {
    setIsOpen(false);
    setIsCreated(true);
  }

  return (
    <div className="flex flex-col items-start gap-3 sm:items-end">
      <Button onClick={handleOpen}>
        <FiPlus
          size={18}
          aria-hidden="true"
        />

        Create Issue
      </Button>

      {isCreated && (
        <Alert variant="success">
          Issue created successfully.
        </Alert>
      )}

      {isOpen && (
        <CreateIssueForm
          onClose={handleClose}
          onSuccess={handleSuccess}
        />
      )}
    </div>
  );
}