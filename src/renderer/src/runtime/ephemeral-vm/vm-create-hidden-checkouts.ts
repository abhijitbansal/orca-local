export const readHiddenVmCheckouts = () => new Set<string>()
export const subscribeHiddenVmCheckouts = () => () => {}
export const withoutHiddenVmWorktrees = <T>(x: T) => x
export const withoutHiddenVmCheckouts = <T>(x: T) => x
export const withoutHiddenVmWorktreesByRepo = <T>(x: T) => x
