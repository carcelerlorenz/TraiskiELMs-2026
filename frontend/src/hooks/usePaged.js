import { useState } from "react";

// Long admin lists show one page at a time. `resetKey` is anything that
// changes the list (search text, filters): a new value goes back to page 1.
export default function usePaged(items, pageSize = 10, resetKey = "") {
  const [state, setState] = useState({ page: 1, key: resetKey });
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(state.key === resetKey ? state.page : 1, pages);
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pages,
    total: items.length,
    first: items.length ? (page - 1) * pageSize + 1 : 0,
    last: Math.min(page * pageSize, items.length),
    setPage: (next) => setState({ page: Math.min(Math.max(1, next), pages), key: resetKey }),
  };
}
