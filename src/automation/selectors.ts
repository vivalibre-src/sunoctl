export const selectors = {
  songRow: [
    "[data-testid='song-row']",
    "[data-sunoctl-song]",
    "article:has(button)",
    "[role='row']:has(button)"
  ],
  title: [
    "[data-testid='song-title']",
    "[data-sunoctl-title]",
    "h2",
    "h3",
    "[aria-label*='title' i]"
  ],
  statusText: [
    "[data-testid='song-status']",
    "[data-sunoctl-status]",
    "[data-testid='published-badge']",
    "[data-testid='private-badge']",
    "[data-testid='draft-badge']",
    "[data-testid='unpublished-badge']",
    "[aria-label*='status' i]",
    "[aria-label*='visibility' i]"
  ],
  dateText: [
    "[data-testid='song-date']",
    "[data-sunoctl-date]",
    "time",
    "[aria-label*='created' i]",
    "[aria-label*='date' i]"
  ],
  moreMenu: [
    "[data-testid='song-menu']",
    "[data-sunoctl-menu]",
    "button[aria-label*='more' i]",
    "button[aria-label*='menu' i]"
  ],
  trashAction: [
    "[data-testid='trash-song']",
    "[data-sunoctl-trash]",
    "text=/\\bMove to Trash\\b/i"
  ],
  confirmTrash: [
    "[data-testid='confirm-trash']",
    "[data-sunoctl-confirm-trash]",
    "text=/\\bMove to Trash\\b/i",
    "text=/\\bConfirm\\b/i"
  ],
  trashedMarker: [
    "[data-testid='trashed']",
    "[data-sunoctl-trashed='true']",
    "text=/\\bTrashed\\b/i"
  ]
} as const;
