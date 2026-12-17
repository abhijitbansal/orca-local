const HTTP_SRCSET_PATTERN =
  /^\s*https?:\/\/[^\s,]+(?:\s+[\d.]+[wx])?(?:\s*,\s*https?:\/\/[^\s,]+(?:\s+[\d.]+[wx])?)*\s*$/i

/** Sanitizers check no protocol in srcset, so a file: or //host candidate would reach another computer's share. */
export const HTTP_SRCSET_SANITIZE_ATTRIBUTE: [string, RegExp] = ['srcSet', HTTP_SRCSET_PATTERN]
