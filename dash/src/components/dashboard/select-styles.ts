import type { CSSObjectWithLabel, StylesConfig } from "react-select";

// react-select takes style objects rather than class names, so these read the HeroUI theme variables that the
// `select`, `list-box-item`, `header` and `tag` styles of `@heroui/styles` are built on.

const FIELD_TRANSITION = "background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease-out";

export const baseSelectStyles: StylesConfig<any, true> = {
	clearIndicator: selectIndicatorStyles,
	control: selectControlStyles,
	dropdownIndicator: selectIndicatorStyles,
	group: (baseStyles) => ({ ...baseStyles, padding: 0 }),
	groupHeading: selectGroupHeadingStyles,
	indicatorSeparator: () => ({ display: "none" }),
	input: selectInputStyles,
	menu: selectMenuStyles,
	menuList: selectMenuListStyles,
	multiValue: selectMultiValueStyles,
	multiValueLabel: selectMultiValueLabelStyles,
	multiValueRemove: selectMultiValueRemoveStyles,
	noOptionsMessage: (baseStyles) => ({ ...baseStyles, color: "var(--muted)" }),
	option: selectOptionStyles,
	placeholder: selectPlaceholderStyles,
	valueContainer: (baseStyles) => ({ ...baseStyles, padding: "0.125rem 0.625rem" }),
};

export function selectControlStyles(baseStyles: CSSObjectWithLabel, { isFocused }: { readonly isFocused: boolean }) {
	return {
		...baseStyles,
		// react-select's own hover style is under this key, and would otherwise draw its blue border around a focused control
		"&:hover": isFocused
			? { borderColor: "var(--field-border-focus)" }
			: { backgroundColor: "var(--default-hover)", borderColor: "var(--field-border-hover)" },
		backgroundColor: "var(--default)",
		borderColor: isFocused ? "var(--field-border-focus)" : "var(--field-border)",
		borderRadius: "var(--field-radius)",
		borderStyle: "solid",
		borderWidth: "var(--field-border-width)",
		boxShadow: isFocused ? "0 0 0 2px var(--focus)" : "none",
		color: "var(--field-foreground)",
		fontSize: "0.875rem",
		lineHeight: "1.25rem",
		maxWidth: "48rem",
		minHeight: "calc(2.25rem + 2 * var(--field-border-width))",
		minWidth: "16rem",
		transition: FIELD_TRANSITION,
	};
}

export function selectMenuStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		backgroundColor: "var(--overlay)",
		borderRadius: "min(32px, calc(var(--radius) * 2 + var(--spacing) * 1.5))",
		boxShadow: "var(--overlay-shadow)",
		color: "var(--overlay-foreground)",
		fontSize: "0.875rem",
		lineHeight: "1.25rem",
		maxWidth: "48rem",
		minWidth: "16rem",
		overflow: "hidden",
	};
}

function selectMenuListStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		display: "flex",
		flexDirection: "column" as const,
		gap: "var(--spacing)",
		padding: "var(--spacing)",
	};
}

function selectGroupHeadingStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		color: "var(--muted)",
		fontSize: "0.75rem",
		fontWeight: 500,
		margin: 0,
		padding: "0.375rem 0.5rem 0.25rem",
		textTransform: "none" as const,
	};
}

function selectIndicatorStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		":hover": {
			color: "var(--field-foreground)",
		},
		"> svg": {
			height: "1rem",
			width: "1rem",
		},
		color: "var(--field-placeholder)",
		padding: "0 0.5rem",
	};
}

function selectInputStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		color: "var(--field-foreground)",
	};
}

function selectMultiValueStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		backgroundColor: "var(--surface)",
		borderRadius: "calc(var(--radius) * 1.5)",
		color: "var(--surface-foreground)",
		maxWidth: "50vw",
	};
}

export function selectMultiValueLabelStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		color: "inherit",
		fontSize: "0.75rem",
		fontWeight: 500,
		lineHeight: "1rem",
		padding: "0.25rem",
		paddingLeft: "0.5rem",
	};
}

function selectMultiValueRemoveStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		":hover": {
			backgroundColor: "var(--surface-hover)",
			color: "var(--surface-foreground)",
		},
		borderRadius: "0 calc(var(--radius) * 1.5) calc(var(--radius) * 1.5) 0",
		color: "var(--muted)",
		paddingLeft: "0.25rem",
		paddingRight: "0.375rem",
	};
}

function selectOptionStyles(
	baseStyles: CSSObjectWithLabel,
	{ isDisabled, isFocused }: { readonly isDisabled: boolean; readonly isFocused: boolean },
) {
	return {
		...baseStyles,
		":active": {
			backgroundColor: "var(--default)",
		},
		alignItems: "center",
		backgroundColor: isFocused ? "var(--default)" : "transparent",
		borderRadius: "calc(var(--radius) * 2)",
		color: "inherit",
		cursor: isDisabled ? "var(--cursor-disabled)" : "var(--cursor-interactive)",
		display: "flex",
		minHeight: "2.25rem",
		opacity: isDisabled ? "var(--disabled-opacity)" : undefined,
		padding: "0.375rem 0.5rem",
	};
}

function selectPlaceholderStyles(baseStyles: CSSObjectWithLabel) {
	return {
		...baseStyles,
		color: "var(--field-placeholder)",
	};
}
