import { inputVariants } from "@heroui/styles";
import clsx from "clsx";
import type { ComponentProps } from "react";
import type { EmbedBuilderField, SettingField } from "@/lib/setting-field.ts";

export function Input<Name extends SettingField | null | undefined = undefined>({
	className,
	id,
	name,
	placeholder,
	...props
}: InputProps<Name>) {
	return (
		<input
			{...props}
			className={inputVariants({ className: clsx("max-w-3xl min-w-48", className), variant: "secondary" })}
			id={id}
			name={name === undefined ? id : (name ?? undefined)}
			placeholder={placeholder}
		/>
	);
}

type InputProps<Name extends SettingField | null | undefined> = Omit<ComponentProps<"input">, "id" | "name"> & {
	readonly id: [Name] extends [undefined] ? EmbedBuilderField | SettingField : string;
	/** Form field to submit the value in. Defaults to `id`; `null` doesn't submit it. */
	readonly name?: Name;
	readonly placeholder: string;
};
