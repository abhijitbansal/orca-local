// Lazy-load offline launch so ordinary CLI calls skip its dependencies (#60342).
export const loadOpenLocalOrca = async () =>
  (await import('./app-launch/open-local-orca.js')).openLocalOrca
