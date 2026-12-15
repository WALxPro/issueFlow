"use client";

import { FiSearch } from "react-icons/fi";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Pagination from "@/components/ui/Pagination";
import LoadingState from "@/components/ui/LoadingState";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";

import IssueFilters from "@/features/issues/components/IssueFilters";
import IssueTable from "@/features/issues/components/IssueTable";

import { useIssues } from "@/features/issues/hooks/useIssues";
import {
  useIssueFilters,
} from "@/features/issues/hooks/useIssueFilters";

export default function IssueList() {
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

  const hasAppliedFilters = Boolean(
    filters.search ||
    filters.status ||
    filters.priority
  );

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
        pagination.page > 1 &&
        pagination.page > pagination.totalPages
      ) {
        return (
          <EmptyState
            title="No issues on this page"
            description="Return to an available page."
          >
            <Button
              variant="secondary"
              onClick={() =>
                setPage(
                  Math.max(1, pagination.totalPages)
                )
              }
            >
              Return to available page
            </Button>
          </EmptyState>
        );
      }

      if (hasAppliedFilters) {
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
          description="Create your first issue to start tracking your software tasks."
        />
      );
    }

    return <IssueTable issues={issues} />;
  }

  return (
    <section
      aria-label="Issue workspace"
      className="rounded-card border border-border bg-surface"
    >

      <IssueFilters
        search={search}
        status={filters.status}
        priority={filters.priority}
        hasFilters={hasFilters}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
        onPriorityChange={setPriority}
        onClear={clearFilters}
      />

      {isFetching && !isPending && !isError && (
        <div className="px-4 pt-3">
          <Alert variant="info">
            Updating issues...
          </Alert>
        </div>
      )}

      <div aria-busy={isFetching}>
        {renderContent()}
      </div>

      {!isError && pagination && (
        <Pagination
          {...pagination}
          itemLabel="issues"
          disabled={isFetching}
          onPageChange={setPage}
        />
      )}

    </section>
  );
}