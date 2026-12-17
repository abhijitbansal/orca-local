// Local-only build: nothing pairs, so no device registry exists. Only the account-lookup types stay,
// because `construction/runtime-construction-dependencies.ts` still names one.
export type DeviceOrcaAccount = { id: string; name: string; computer?: string }

/** Who typed a device's messages: the account claim, its computer, and the relayed phone if any. */
export type PairedDeviceTypist = DeviceOrcaAccount & { phone?: string }

export type PairedDeviceAccountLookup = (
  pairedDeviceId: string,
  connectionClaim?: DeviceOrcaAccount | null
) => PairedDeviceTypist | null
