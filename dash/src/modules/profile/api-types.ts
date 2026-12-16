export const ApiKeyPermission = {
	Read: "Read",
	Write: "Write",
} as const;

export type ApiKeyPermission = (typeof ApiKeyPermission)[keyof typeof ApiKeyPermission];
