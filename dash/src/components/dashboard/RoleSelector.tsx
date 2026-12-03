import { type PropsWithChildren, useState } from "react";
import Select, { components, type GroupBase, type OptionProps, type StylesConfig } from "react-select";
import type { Role } from "@/lib/guild.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import { baseSelectStyles, selectMultiValueLabelStyles } from "./select-styles.ts";

const roleSelectStyles: StylesConfig<RoleWithResolvedColor, true> = {
	...baseSelectStyles,
	multiValueLabel: (baseStyles, state) => ({
		...selectMultiValueLabelStyles(baseStyles),
		":before": {
			backgroundColor: state.data.resolvedColor,
			borderRadius: "50%",
			content: "''",
			flexShrink: "0",
			height: "0.625rem",
			width: "0.625rem",
		},
		alignItems: "center",
		display: "flex",
		gap: "0.375rem",
	}),
};

const selectComponents = { Option } as const;

export function RoleSelector({
	"aria-label": ariaLabel,
	children,
	defaultValues,
	inputId,
	max,
	menuPlacement = "auto",
	onChange,
	roles,
	settingId,
}: RoleSelectorProps) {
	const [values, setValues] = useState(defaultValues as Readonly<typeof defaultValues>);

	const roleOptions = roles.map((role) => ({
		...role,
		resolvedColor: decimalRoleColorToHex(role.color),
	}));

	return (
		<>
			<input
				className="hidden size-0"
				name={settingId}
				readOnly
				type="hidden"
				value={values.map(({ id }) => id).join(",")}
			/>

			<label className="flex flex-col gap-2" htmlFor={inputId}>
				{children}

				<Select
					closeMenuOnSelect={false}
					components={selectComponents}
					getOptionLabel={(option) => option.name}
					getOptionValue={(option) => option.id}
					aria-label={ariaLabel}
					inputId={inputId}
					instanceId={`${inputId}-select`}
					isMulti
					menuPlacement={menuPlacement}
					onChange={(newValues) => {
						if (newValues.length > max) return;

						setValues(newValues);
						onChange?.(newValues);
					}}
					options={roleOptions}
					placeholder="e.g. Member"
					styles={roleSelectStyles}
					value={values}
				/>
			</label>
		</>
	);
}

function Option<
	IsMulti extends boolean = false,
	Group extends GroupBase<RoleWithResolvedColor> = GroupBase<RoleWithResolvedColor>,
>({ children, ...props }: OptionProps<RoleWithResolvedColor, IsMulti, Group>) {
	return (
		<components.Option {...props}>
			<span className="flex flex-1 items-center gap-2 text-left">
				<div className="size-3.5 rounded-full" style={{ backgroundColor: props.data.resolvedColor }} />

				<span className="flex w-full items-center">{children}</span>
			</span>
		</components.Option>
	);
}

interface RoleSelectorProps extends PropsWithChildren {
	readonly defaultValues: RoleWithResolvedColor[];
	/** Names the input, for when the children have no label for it. */
	readonly "aria-label"?: string;
	/** Id for the input where the user can type */
	readonly inputId: string;
	readonly max: number;
	readonly menuPlacement?: "auto" | "top" | "bottom";
	onChange?(newValues: readonly RoleWithResolvedColor[]): void;
	readonly roles: Role[];
	/** Form field to submit the selected ids in, comma-separated. Without it, they aren't submitted. */
	readonly settingId?: string;
}

type RoleWithResolvedColor = Role & { readonly resolvedColor: string };
