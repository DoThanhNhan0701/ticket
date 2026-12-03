import { useEffect, useRef } from "react";
import { useDebounce } from "./use-debounce";

export const searchDebounceMs = 700;

export function useDebouncedSearch(
  value: string,
  onSearch: () => void,
  enabled = true,
) {
  const settled = useDebounce(value, searchDebounceMs);
  const lastApplied = useRef(value);

  useEffect(() => {
    if (!enabled || settled !== value || settled === lastApplied.current)
      return;
    lastApplied.current = settled;
    onSearch();
  }, [enabled, onSearch, settled, value]);

  return () => {
    lastApplied.current = value;
  };
}
