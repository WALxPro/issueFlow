"use client";

import {
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

import {
  useRouter,
  usePathname,
  useSearchParams,
} from "next/navigation";

import {
  listIssuesSchema,
} from "@/shared/schemas/issue.schema";

const defaultFilters = {
  search: "",
  page: 1,
  limit: 10,
};

export function useIssueFilters() {
  const { replace } = useRouter();

  const pathname = usePathname();

  const searchParams = useSearchParams();

  const queryString = searchParams.toString();

  const filters = useMemo(() => {
    const result = listIssuesSchema.safeParse(
      Object.fromEntries(
        new URLSearchParams(queryString)
      )
    );

    return result.success
      ? result.data
      : defaultFilters;
  }, [queryString]);

  const [search, setSearch] = useState(
    filters.search
  );

  const [previousUrlSearch, setPreviousUrlSearch] =
    useState(filters.search);

  if (previousUrlSearch !== filters.search) {
    setPreviousUrlSearch(filters.search);
    setSearch(filters.search);
  }

  const updateFilters = useCallback(
    (changes) => {
      const nextFilters = {
        ...filters,
        ...changes,
      };

      const params = new URLSearchParams();

      if (nextFilters.search) {
        params.set(
          "search",
          nextFilters.search
        );
      }

      if (nextFilters.status) {
        params.set(
          "status",
          nextFilters.status
        );
      }

      if (nextFilters.priority) {
        params.set(
          "priority",
          nextFilters.priority
        );
      }

      if (nextFilters.page !== 1) {
        params.set(
          "page",
          String(nextFilters.page)
        );
      }

      if (nextFilters.limit !== 10) {
        params.set(
          "limit",
          String(nextFilters.limit)
        );
      }

      const query = params.toString();

      const url = query
        ? `${pathname}?${query}`
        : pathname;

      replace(url, {
        scroll: false,
      });
    },
    [filters, pathname, replace]
  );

  useEffect(() => {
    const normalizedSearch = search.trim();

    if (normalizedSearch === filters.search) {
      return;
    }

    const timeout = setTimeout(() => {
      updateFilters({
        search: normalizedSearch,
        page: 1,
      });
    }, 300);

    return () => clearTimeout(timeout);
  }, [
    search,
    filters.search,
    updateFilters,
  ]);

  function setStatus(status) {
    updateFilters({
      search: search.trim(),
      status,
      page: 1,
    });
  }

  function setPriority(priority) {
    updateFilters({
      search: search.trim(),
      priority,
      page: 1,
    });
  }

  function setPage(page) {
    updateFilters({
      page,
    });
  }

  function clearFilters() {
    setSearch("");

    updateFilters({
      search: "",
      status: undefined,
      priority: undefined,
      page: 1,
    });
  }

  const hasFilters = Boolean(
    search ||
    filters.search ||
    filters.status ||
    filters.priority
  );

  return {
    filters,
    search,
    setSearch,
    setStatus,
    setPriority,
    setPage,
    clearFilters,
    hasFilters,
  };
}