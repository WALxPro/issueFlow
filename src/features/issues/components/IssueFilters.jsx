import FilterBar from "@/components/ui/FilterBar";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";

export default function IssueFilters({
  search,
  status,
  priority,
  hasFilters,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onClear,
}) {
  return (
    <FilterBar>

      <div className="min-w-0 flex-1">
        <SearchInput
          aria-label="Search issues"
          placeholder="Search issues..."
          value={search}
          maxLength={120}
          onChange={(event) =>
            onSearchChange(event.target.value)
          }
        />
      </div>

      <div className="w-full sm:w-40">
        <Select
          aria-label="Status"
          value={status ?? ""}
          onChange={(event) =>
            onStatusChange(event.target.value)
          }
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">
            In Progress
          </option>
          <option value="RESOLVED">
            Resolved
          </option>
        </Select>
      </div>

      <div className="w-full sm:w-40">
        <Select
          aria-label="Priority"
          value={priority ?? ""}
          onChange={(event) =>
            onPriorityChange(event.target.value)
          }
        >
          <option value="">All priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </Select>
      </div>

      {hasFilters && (
        <Button
          type="button"
          variant="ghost"
          onClick={onClear}
        >
          Clear filters
        </Button>
      )}

    </FilterBar>
  );
}