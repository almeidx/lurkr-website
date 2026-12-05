// Modified version of https://ariakit.org/examples/combobox-textarea

import { Combobox, ComboboxItem, ComboboxPopover, useComboboxStore, useStoreState } from "@ariakit/react";
import { textAreaVariants } from "@heroui/styles";
import clsx from "clsx";
import { matchSorter } from "match-sorter";
import {
	type ChangeEvent,
	type KeyboardEvent,
	useDeferredValue,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import getCaretCoordinates from "textarea-caret";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { EmbedBuilderField, SettingField } from "@/lib/setting-field.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import { emojiImage } from "@/utils/discord-cdn.ts";

const triggers = new Set(["@", ":", "{"]);

export function Textarea({
	id,
	emojis,
	max,
	min,
	placeholder,
	placeholders,
	roles,
	value,
	setValue,
	emulateInput,
	required,
}: TextareaWithAutocompleteProps) {
	const ref = useRef<HTMLTextAreaElement>(null);
	const [trigger, setTrigger] = useState<string | null>(null);
	const [caretOffset, setCaretOffset] = useState<number | null>(null);

	const combobox = useComboboxStore();

	const searchValue = useStoreState(combobox, "value");
	const mounted = useStoreState(combobox, "mounted");
	const deferredSearchValue = useDeferredValue(searchValue);

	const matches = matchSorter(getList(trigger, emojis, roles, placeholders), deferredSearchValue, {
		baseSort: (a, b) => (a.index < b.index ? -1 : 1),
		keys: ["name"],
	}).slice(0, 10);

	const hasMatches = Boolean(matches.length);

	useLayoutEffect(() => {
		combobox.setOpen(hasMatches);
	}, [combobox, hasMatches]);

	useLayoutEffect(() => {
		if (caretOffset !== null) {
			ref.current?.setSelectionRange(caretOffset, caretOffset);
		}
	}, [caretOffset]);

	// oxlint-disable-next-line react/exhaustive-effect-dependencies -- intentional: re-render the combobox when the textarea value changes
	useEffect(() => combobox.render(), [combobox, value]);

	function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
		if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
			combobox.hide();
		}
	}

	function onChange(event: ChangeEvent<HTMLTextAreaElement>) {
		const trigger = getTrigger(event.target);
		const searchValue = getSearchValue(event.target);

		if (trigger) {
			setTrigger(trigger);
			combobox.show();
		} else if (!searchValue) {
			setTrigger(null);
			combobox.hide();
		}

		setValue(event.target.value);
		combobox.setInputValue(searchValue);
	}

	function onItemClick(value: Emoji | PlaceholderValue | Role | undefined) {
		return () => {
			const textarea = ref.current;
			if (!textarea || !value) return;

			const offset = getTriggerOffset(textarea);

			const displayValue = getValue(value, trigger);
			if (!displayValue) return;

			setTrigger(null);
			setValue(replaceValue(offset, searchValue, displayValue));

			const nextCaretOffset = offset + displayValue.length + 1;
			setCaretOffset(nextCaretOffset);
		};
	}

	return (
		<>
			<Combobox
				autoSelect
				render={
					<textarea
						className={textAreaVariants({
							className: clsx(
								"w-full max-w-3xl",
								emulateInput ? "resize-none overflow-y-hidden" : "max-h-256 resize-y",
							),
							variant: "secondary",
						})}
						id={id}
						maxLength={max}
						minLength={min}
						name={id}
						onChange={onChange}
						onKeyDown={onKeyDown}
						onPointerDown={combobox.hide}
						onScroll={combobox.render}
						placeholder={placeholder}
						ref={ref}
						required={required}
						rows={emulateInput ? 1 : 4}
					/>
				}
				setValueOnChange={false}
				showOnChange={false}
				showOnClick={false}
				showOnKeyPress={false}
				store={combobox}
				value={value}
			/>

			{mounted && (
				<ComboboxPopover
					className="z-10000 flex flex-col gap-1 rounded-2xl bg-overlay p-1 text-sm text-overlay-foreground shadow-overlay outline-none"
					fitViewport
					getAnchorRect={() => (ref.current ? getAnchorRect(ref.current) : null)}
					hidden={!hasMatches}
					store={combobox}
				>
					{matches.map((value) => (
						<ComboboxItem
							className="flex min-h-9 cursor-(--cursor-interactive) items-center gap-2 rounded-xl px-2 py-1.5 outline-none data-active-item:bg-default"
							data-id={value.id}
							focusOnHover
							key={value.id}
							onClick={onItemClick(value)}
							value={value.name}
						>
							{trigger === ":" ? (
								<img
									alt={`${value.name} emoji`}
									className="size-4"
									decoding="async"
									height={16}
									loading="lazy"
									src={emojiImage(value.id, (value as Emoji).animated)}
									width={16}
								/>
							) : trigger === "@" ? (
								<div
									className="size-4 rounded-full"
									style={{
										backgroundColor: decimalRoleColorToHex((value as Role).color),
									}}
								/>
							) : null}
							<span>{value.name}</span>
						</ComboboxItem>
					))}
				</ComboboxPopover>
			)}
		</>
	);
}

interface TextareaWithAutocompleteProps {
	readonly emojis: Emoji[];
	readonly id: EmbedBuilderField | SettingField;
	readonly max: number;
	readonly min: number;
	readonly placeholder: string;
	readonly placeholders: PlaceholderValue[];
	readonly roles: Role[];
	setValue(value: string | ((prevValue: string) => string)): void;
	readonly value: string;
	readonly emulateInput?: boolean;
	readonly required?: boolean;
}

function getTriggerOffset(element: HTMLTextAreaElement) {
	const { value, selectionStart } = element;
	for (let idx = selectionStart; idx >= 0; idx--) {
		const char = value[idx];
		if (char && triggers.has(char)) {
			return idx;
		}
	}

	return -1;
}

function getTrigger(element: HTMLTextAreaElement) {
	const { value, selectionStart } = element;

	const previousChar = value[selectionStart - 1];
	if (!previousChar) return null;

	return triggers.has(previousChar) ? previousChar : null;
}

function getSearchValue(element: HTMLTextAreaElement) {
	const offset = getTriggerOffset(element);
	if (offset === -1) return "";

	return element.value.slice(offset + 1, element.selectionStart);
}

function getAnchorRect(element: HTMLTextAreaElement) {
	const offset = getTriggerOffset(element);

	const { left, top, height } = getCaretCoordinates(element, offset + 1);
	const { x, y } = element.getBoundingClientRect();

	return {
		height,
		x: left + x - element.scrollLeft,
		y: top + y - element.scrollTop,
	};
}

function replaceValue(offset: number, searchValue: string, displayValue: string) {
	return (prevValue: string) => {
		return `${prevValue.slice(0, offset)}${displayValue} ${prevValue.slice(offset + searchValue.length + 1)}`;
	};
}

function getList(
	trigger: string | null,
	emojis: Emoji[],
	roles: Role[],
	placeholders: PlaceholderValue[],
): Emoji[] | PlaceholderValue[] | Role[] {
	switch (trigger) {
		case "@":
			return roles;
		case ":":
			return emojis;
		case "{":
			return placeholders;
		default:
			return [];
	}
}

function getValue(value: Emoji | PlaceholderValue | Role, trigger: string | null): string | undefined {
	switch (trigger) {
		case "@":
			return `<@&${(value as Role).id}>`;

		case ":": {
			const { animated, id, name } = value as Emoji;
			return `<${animated ? "a" : ""}:${name}:${id}>`;
		}

		case "{":
			return value.id;

		default:
			// oxlint-disable-next-line unicorn/no-useless-undefined -- noImplicitReturns requires an explicit value return on all paths
			return undefined;
	}
}

export interface PlaceholderValue {
	id: string;
	name: string;
}
