import { Alert, Button, Skeleton, toast } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { type ChangeEvent, lazy, type ReactNode, Suspense, useRef, useState } from "react";
import ArrowUpFromLine from "~icons/gravity-ui/arrow-up-from-line";
import Picture from "~icons/gravity-ui/picture";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { FileDropzone } from "@/components/file-dropzone.tsx";
import { api } from "@/lib/api.ts";
import { userBackgroundQueryOptions } from "@/modules/profile/api.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

const CropBackgroundDialog = lazy(async () =>
	import("@/modules/profile/crop-background-dialog.tsx").then((mod) => ({ default: mod.CropBackgroundDialog })),
);
const DeleteBackgroundDialog = lazy(async () =>
	import("@/modules/profile/delete-background-dialog.tsx").then((mod) => ({ default: mod.DeleteBackgroundDialog })),
);

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function BackgroundManager({ blacklistedUntil }: { readonly blacklistedUntil: string | null }) {
	if (blacklistedUntil) {
		return <BackgroundBlacklistNotice until={blacklistedUntil} />;
	}

	return (
		<Suspense fallback={<BackgroundManagerSkeleton />}>
			<UserBackgroundSection />
		</Suspense>
	);
}

export function BackgroundManagerSkeleton() {
	return (
		<BackgroundLayout actions={null}>
			<Skeleton className="aspect-4/2 w-full rounded-2xl sm:aspect-4/1" />
		</BackgroundLayout>
	);
}

function UserBackgroundSection() {
	const { data: background } = useSuspenseQuery(userBackgroundQueryOptions());

	if (background.status === "blacklisted") {
		return <BackgroundBlacklistNotice until={background.until} />;
	}

	return <BackgroundEditor backgroundUrl={background.status === "set" ? background.url : null} />;
}

function BackgroundBlacklistNotice({ until }: { readonly until: string }) {
	return (
		<BackgroundLayout actions={null}>
			<Alert status="warning">
				<Alert.Indicator />
				<Alert.Content>
					<Alert.Title>Custom backgrounds are disabled for your account</Alert.Title>
					<Alert.Description>
						Your access to custom rank card backgrounds was revoked due to past offenses. It will be restored on{" "}
						<time dateTime={until} suppressHydrationWarning>
							{new Date(until).toLocaleDateString(undefined, {
								day: "numeric",
								month: "long",
								year: "numeric",
							})}
						</time>
						.
					</Alert.Description>
				</Alert.Content>
			</Alert>
		</BackgroundLayout>
	);
}

function BackgroundEditor({ backgroundUrl }: { readonly backgroundUrl: string | null }) {
	const queryClient = useQueryClient();
	const { queryKey } = userBackgroundQueryOptions();
	const [error, setError] = useState<string | null>(null);
	const [pendingFile, setPendingFile] = useState<File | null>(null);
	const [deleteModalOpen, setDeleteModalOpen] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const upload = useMutation({
		mutationFn: async (file: File) => {
			const body = new FormData();
			body.append("file", file);

			await api.post("users/@me/background", { body });
		},
		// Returned, so the crop dialog stays open until the new background shows
		onSuccess: async () => queryClient.invalidateQueries({ queryKey }),
	});

	const remove = useMutation({
		mutationFn: async () => api.delete("users/@me/background"),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to delete background.")),
		onSuccess: () => {
			queryClient.setQueryData(queryKey, { status: "none" });
			setDeleteModalOpen(false);
		},
	});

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
		await upload.mutateAsync(croppedFile);
		closeCropModal();
	}

	function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		if (file) validateAndOpenCrop(file);
	}

	function handleFileDrop(file: File | null) {
		if (file) validateAndOpenCrop(file);
	}

	return (
		<BackgroundLayout
			actions={
				backgroundUrl && (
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
				)
			}
		>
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
				<FileDropzone
					className="aspect-4/2 sm:aspect-4/1"
					onFileDrop={handleFileDrop}
					onPress={() => fileInputRef.current?.click()}
				>
					<span className="flex flex-col items-center gap-2 text-muted">
						<ArrowUpFromLine className="size-8" />
						<span className="text-sm">Drag & drop or click to upload</span>
						<span className="text-xs">JPEG, PNG, or WebP. Max 5 MB.</span>
					</span>
				</FileDropzone>
			)}

			{error && <p className="text-sm text-danger-soft-foreground">{error}</p>}

			<Suspense>
				{pendingFile && (
					<CropBackgroundDialog file={pendingFile} onClose={closeCropModal} onConfirm={handleCropConfirm} />
				)}

				{deleteModalOpen && (
					<DeleteBackgroundDialog
						isDeleting={remove.isPending}
						onClose={() => setDeleteModalOpen(false)}
						onConfirm={() => remove.mutate()}
					/>
				)}
			</Suspense>
		</BackgroundLayout>
	);
}

function BackgroundLayout({ actions, children }: { readonly actions: ReactNode; readonly children: ReactNode }) {
	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<div className="flex items-center gap-2">
						<Picture className="size-5 text-muted" />
						<h3 className={typographyVariants({ type: "h5" }).base()}>Background Image</h3>
					</div>
					<p className="text-sm text-muted">Used as the background of your rank card.</p>
				</div>

				{actions}
			</div>

			{children}
		</div>
	);
}
