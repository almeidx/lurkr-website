import { Button, Typography } from "@heroui/react";
import { type ChangeEvent, type DragEvent, lazy, Suspense, useRef, useState } from "react";
import ArrowUpFromLine from "~icons/gravity-ui/arrow-up-from-line";
import Picture from "~icons/gravity-ui/picture";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { api } from "@/lib/api.ts";
import { getUserBackground } from "./-get-user-background.ts";

const CropBackgroundDialog = lazy(async () =>
	import("./-crop-background-dialog.tsx").then((mod) => ({ default: mod.CropBackgroundDialog })),
);
const DeleteBackgroundDialog = lazy(async () =>
	import("./-delete-background-dialog.tsx").then((mod) => ({ default: mod.DeleteBackgroundDialog })),
);

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function BackgroundManager({ initialUrl }: { readonly initialUrl: string | null }) {
	const [backgroundUrl, setBackgroundUrl] = useState(initialUrl);
	const [error, setError] = useState<string | null>(null);
	const [pendingFile, setPendingFile] = useState<File | null>(null);
	const [deleteModalOpen, setDeleteModalOpen] = useState(false);
	const isDragging = useRef(false);
	const dropzoneRef = useRef<HTMLButtonElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	function validateAndOpenCrop(file: File) {
		if (!ACCEPTED_TYPES.includes(file.type)) {
			setError("Invalid file type. Supported: JPEG, PNG, WebP.");
			return;
		}

		if (file.size > MAX_FILE_SIZE) {
			setError("File too large. Maximum size is 5 MB.");
			return;
		}

		setError(null);
		setPendingFile(file);
	}

	function closeCropModal() {
		setPendingFile(null);
		if (fileInputRef.current) fileInputRef.current.value = "";
	}

	async function handleCropConfirm(croppedFile: File) {
		const formData = new FormData();
		formData.append("file", croppedFile);

		await api.post("users/@me/background", { body: formData });

		// The upload already succeeded, so failing to load the new URL only leaves the old preview.
		const url = await getUserBackground().catch((error: unknown) => {
			console.error("Failed to load the new background", error);
			return null;
		});
		if (url) setBackgroundUrl(url);

		closeCropModal();
	}

	async function handleDeleteConfirm() {
		await api.delete("users/@me/background");
		setBackgroundUrl(null);
		setDeleteModalOpen(false);
	}

	function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		if (file) validateAndOpenCrop(file);
	}

	function setDragActive(active: boolean) {
		isDragging.current = active;
		if (!dropzoneRef.current) return;
		dropzoneRef.current.classList.toggle("border-accent", active);
		dropzoneRef.current.classList.toggle("bg-accent-soft", active);
		dropzoneRef.current.classList.toggle("border-field-border", !active);
		dropzoneRef.current.classList.toggle("hover:border-field-border-hover", !active);
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		setDragActive(false);
		const file = event.dataTransfer.files[0];
		if (file) validateAndOpenCrop(file);
	}

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		if (!isDragging.current) setDragActive(true);
	}

	function handleDragLeave(event: DragEvent) {
		event.preventDefault();
		setDragActive(false);
	}

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<div className="flex items-center gap-2">
						<Picture className="size-5 text-muted" />
						<Typography render={({ children, ...domProps }) => <h3 {...domProps}>{children}</h3>} type="h5">
							Background Image
						</Typography>
					</div>
					<p className="text-sm text-muted">Used as the background of your rank card.</p>
				</div>

				{backgroundUrl && (
					<div className="flex gap-2">
						<Button className="font-medium" onPress={() => fileInputRef.current?.click()} size="sm" variant="secondary">
							<ArrowUpFromLine className="size-4" />
							Replace
						</Button>
						<Button
							aria-label="Delete background"
							isIconOnly
							onPress={() => setDeleteModalOpen(true)}
							size="sm"
							variant="danger"
						>
							<TrashBin className="size-4" />
						</Button>
					</div>
				)}
			</div>

			<input
				accept={ACCEPTED_TYPES.join(",")}
				className="hidden"
				onChange={handleFileInput}
				ref={fileInputRef}
				type="file"
			/>

			{backgroundUrl ? (
				<div className="overflow-hidden rounded-2xl border border-border">
					<img
						alt="Your rank card background"
						className="aspect-4/1 w-full object-cover"
						height={240}
						src={backgroundUrl}
						width={960}
					/>
				</div>
			) : (
				<Button
					className="aspect-4/2 h-auto w-full rounded-2xl border-2 border-dashed border-field-border font-normal whitespace-normal hover:border-field-border-hover sm:aspect-4/1"
					onPress={() => fileInputRef.current?.click()}
					ref={dropzoneRef}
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
					<div className="flex flex-col items-center gap-2 text-muted">
						<ArrowUpFromLine className="size-8" />
						<p className="text-sm">Drag & drop or click to upload</p>
						<p className="text-xs">JPEG, PNG, or WebP. Max 5 MB.</p>
					</div>
				</Button>
			)}

			{error && <p className="text-sm text-danger-soft-foreground">{error}</p>}

			<Suspense>
				{pendingFile && (
					<CropBackgroundDialog file={pendingFile} onClose={closeCropModal} onConfirm={handleCropConfirm} />
				)}

				{deleteModalOpen && (
					<DeleteBackgroundDialog onClose={() => setDeleteModalOpen(false)} onConfirm={handleDeleteConfirm} />
				)}
			</Suspense>
		</div>
	);
}
