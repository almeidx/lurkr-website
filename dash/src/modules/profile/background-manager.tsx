import { Alert, Button, toast } from "@heroui/react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { type ChangeEvent, lazy, Suspense, useRef, useState } from "react";
import ArrowUpFromLine from "~icons/gravity-ui/arrow-up-from-line";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { FileDropzone } from "@/components/file-dropzone.tsx";
import type { UserBackground } from "@/modules/profile/api-types.ts";
import {
	backgroundKnownFromUser,
	deleteUserBackground,
	uploadUserBackground,
	userBackgroundQueryOptions,
} from "@/modules/profile/api.ts";
import { BackgroundHeader, BackgroundManagerSkeleton } from "@/modules/profile/background-manager-skeleton.tsx";
import { InlineError } from "@/modules/profile/inline-error.tsx";
import { BACKGROUND_MAX_FILE_SIZE_MB, BACKGROUND_TYPES } from "@/modules/profile/limits.ts";
import type { User } from "@/modules/session/api-types.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

const CropBackgroundDialog = lazy(async () =>
	import("@/modules/profile/crop-background-dialog.tsx").then((mod) => ({ default: mod.CropBackgroundDialog })),
);
const DeleteBackgroundDialog = lazy(async () =>
	import("@/modules/profile/delete-background-dialog.tsx").then((mod) => ({ default: mod.DeleteBackgroundDialog })),
);

const MAX_FILE_SIZE = BACKGROUND_MAX_FILE_SIZE_MB * 1024 * 1024;
const TYPE_NAMES = Object.values(BACKGROUND_TYPES);
const UPLOAD_HINT = `${new Intl.ListFormat("en", { type: "disjunction" }).format(TYPE_NAMES)}. Max ${BACKGROUND_MAX_FILE_SIZE_MB} MB.`;

export function BackgroundManager({ user }: { readonly user: User }) {
	const known = backgroundKnownFromUser(user);

	return known ? (
		<Background background={known} />
	) : (
		<Suspense fallback={<BackgroundManagerSkeleton />}>
			<LoadedBackground />
		</Suspense>
	);
}

function LoadedBackground() {
	const { data: background } = useSuspenseQuery(userBackgroundQueryOptions());

	return <Background background={background} />;
}

function Background({ background }: { readonly background: UserBackground }) {
	if (background.status === "blacklisted") {
		return <BackgroundBlacklistNotice until={background.until} />;
	}

	return <BackgroundEditor backgroundUrl={background.status === "set" ? background.url : null} />;
}

function BackgroundBlacklistNotice({ until }: { readonly until: string }) {
	return (
		<>
			<BackgroundHeader />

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
		</>
	);
}

function BackgroundEditor({ backgroundUrl }: { readonly backgroundUrl: string | null }) {
	const queryClient = useQueryClient();
	const [error, setError] = useState<string | null>(null);
	const [pendingFile, setPendingFile] = useState<File | null>(null);
	const [deleteModalOpen, setDeleteModalOpen] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const upload = useMutation({
		mutationFn: uploadUserBackground,
		// Returned, so the crop dialog stays open until the new background shows
		onSuccess: async () => queryClient.invalidateQueries({ queryKey: userBackgroundQueryOptions().queryKey }),
	});

	const remove = useMutation({
		mutationFn: deleteUserBackground,
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to delete background.")),
		onSuccess: () => {
			queryClient.setQueryData(userBackgroundQueryOptions().queryKey, { status: "none" });
			setDeleteModalOpen(false);
		},
	});

	function validateAndOpenCrop(file: File) {
		if (!Object.hasOwn(BACKGROUND_TYPES, file.type)) {
			setError(`Invalid file type. Supported: ${TYPE_NAMES.join(", ")}.`);
			return;
		}

		if (file.size > MAX_FILE_SIZE) {
			setError(`File too large. Maximum size is ${BACKGROUND_MAX_FILE_SIZE_MB} MB.`);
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
		<>
			<BackgroundHeader
				action={
					backgroundUrl && (
						<div className="flex gap-2">
							<Button
								className="font-medium"
								onPress={() => fileInputRef.current?.click()}
								size="sm"
								variant="secondary"
							>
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
			/>

			<input
				accept={Object.keys(BACKGROUND_TYPES).join(",")}
				className="hidden"
				onChange={handleFileInput}
				ref={fileInputRef}
				type="file"
			/>

			{backgroundUrl ? (
				<div className="overflow-hidden rounded-field border border-border">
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
						<span className="text-xs">{UPLOAD_HINT}</span>
					</span>
				</FileDropzone>
			)}

			<InlineError error={error} />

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
		</>
	);
}
