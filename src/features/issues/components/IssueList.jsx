"use client";

import { useState } from "react";

import { FiSearch } from "react-icons/fi";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Pagination from "@/components/ui/Pagination";
import LoadingState from "@/components/ui/LoadingState";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";

import IssueFilters from "@/features/issues/components/IssueFilters";
import IssueTable from "@/features/issues/components/IssueTable";
import ViewIssueDialog from "@/features/issues/components/ViewIssueDialog";
import EditIssueDialog from "@/features/issues/components/EditIssueDialog";
import DeleteIssueDialog from "@/features/issues/components/DeleteIssueDialog";

import {
  useIssues,
} from "@/features/issues/hooks/useIssues";

import {
  useIssueFilters,
} from "@/features/issues/hooks/useIssueFilters";

export default function IssueList() {
  const [
    activeDialog,
    setActiveDialog,
  ] = useState(null);

  const [
    successMessage,
    setSuccessMessage,
  ] = useState("");

  const {
    filters,
    search,
    setSearch,
    setStatus,
    setPriority,
    setPage,
    clearFilters,
    hasFilters,
  } = useIssueFilters();

  const {
    data,
    error,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useIssues(filters);

  const issues = data?.issues ?? [];

  const pagination = data?.pagination;

  function handleView(issueId) {
    setActiveDialog({
      type: "view",
      issueId,
    });
  }

  function handleEdit(issueId) {
    setSuccessMessage("");

    setActiveDialog({
      type: "edit",
      issueId,
    });
  }

  function handleDelete(issue) {
    setSuccessMessage("");

    setActiveDialog({
      type: "delete",
      issue,
    });
  }

  function handleClose() {
    setActiveDialog(null);
  }

  function handleUpdateSuccess() {
    handleClose();

    setSuccessMessage(
      "Issue updated successfully."
    );
  }

  function handleDeleteSuccess() {
    handleClose();

    setSuccessMessage(
      "Issue deleted successfully."
    );
  }

  function renderContent() {
    if (isPending) {
      return (
        <LoadingState message="Loading issues..." />
      );
    }

    if (isError) {
      return (
        <ErrorState
          message={
            error?.message ??
            "Unable to load issues."
          }
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      );
    }

    if (issues.length === 0) {
      if (
        pagination &&
        pagination.page > 1 &&
        pagination.page > pagination.totalPages
      ) {
        return (
          <EmptyState
            title="No issues on this page"
            description="This page is no longer available."
          >
            <Button
              variant="secondary"
              onClick={() =>
                setPage(
                  Math.max(
                    1,
                    pagination.totalPages
                  )
                )
              }
            >
              Return to available page
            </Button>
          </EmptyState>
        );
      }

      if (hasFilters) {
        return (
          <EmptyState
            icon={FiSearch}
            title="No matching issues"
            description="Try changing your search or filters."
          >
            <Button
              variant="secondary"
              onClick={clearFilters}
            >
              Reset search and filters
            </Button>
          </EmptyState>
        );
      }

      return (
        <EmptyState
          title="No issues yet"
          description="Create your first issue to get started."
        />
      );
    }

    return (
      <IssueTable
        issues={issues}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    );
  }

  return (
    <section
      aria-label="Issue workspace"
      className="space-y-4 rounded-card border border-border bg-surface p-4 sm:p-6"
    >

      {successMessage && (
        <Alert variant="success">
          {successMessage}
        </Alert>
      )}

      <IssueFilters
        search={search}
        status={filters.status}
        priority={filters.priority}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
        onPriorityChange={setPriority}
        onClear={clearFilters}
        hasFilters={hasFilters}
      />

      {isFetching && !isPending && !isError && (
        <Alert variant="info">
          Updating issues...
        </Alert>
      )}

      <div aria-busy={isFetching}>
        {renderContent()}
      </div>

      {pagination && !isError && (
        <Pagination
          {...pagination}
          itemLabel="issues"
          disabled={isFetching}
          onPageChange={setPage}
        />
      )}

      {activeDialog?.type === "view" && (
        <ViewIssueDialog
          key={activeDialog.issueId}
          issueId={activeDialog.issueId}
          onClose={handleClose}
        />
      )}

      {activeDialog?.type === "edit" && (
        <EditIssueDialog
          key={activeDialog.issueId}
          issueId={activeDialog.issueId}
          onClose={handleClose}
          onSuccess={handleUpdateSuccess}
        />
      )}

      {activeDialog?.type === "delete" && (
        <DeleteIssueDialog
          key={activeDialog.issue.id}
          issue={activeDialog.issue}
          onClose={handleClose}
          onSuccess={handleDeleteSuccess}
        />
      )}

    </section>
  );
}