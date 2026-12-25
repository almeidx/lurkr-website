import { Button } from "@heroui/react";
import clsx from "clsx";
import { type DragEvent, type PropsWithChildren, useState } from "react";

export function FileDropzone({ children, className, onFileDrop, onPress }: FileDropzoneProps) {
	const [isDragging, setIsDragging] = useState(false);

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		setIsDragging(true);
	}

	function handleDragLeave(event: DragEvent) {
		event.preventDefault();
		setIsDragging(false);
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		setIsDragging(false);

		// Selected text or a link can be dropped too, and holds no file
		const file = event.dataTransfer.files[0];
		if (file) onFileDrop(file);
	}

	return (
		<Button
			className={clsx(
				"h-auto w-full rounded-2xl border-2 border-dashed font-normal whitespace-normal",
				isDragging ? "border-accent bg-accent-soft" : "border-field-border hover:border-field-border-hover",
				className,
			)}
			onPress={onPress}
			// React Aria's Button drops drag handlers, so they go on the element it renders
			render={(domProps) => (
				<button
					{...domProps}
					onDragLeave={handleDragLeave}
					onDragOver={handleDragOver}
					onDrop={handleDrop}
					type="button"
				/>
			)}
			variant="outline"
		>
			{children}
		</Button>
	);
}

interface FileDropzoneProps extends PropsWithChildren {
	readonly className?: string;
	onFileDrop(file: File): void;
	onPress(): void;
}
