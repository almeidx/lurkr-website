import { Alert, Button, toast } from "@heroui/react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { type ChangeEvent, lazy, Suspense, useReducer, useRef } from "react";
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
import { backgroundFlowReducer, initialBackgroundFlow } from "@/modules/profile/background-flow.ts";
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

const UPLOAD_HINT = `${new Intl.ListFormat("en", { type: "disjunction" }).format(Object.values(BACKGROUND_TYPES))}. Max ${BACKGROUND_MAX_FILE_SIZE_MB} MB.`;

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
	// The flow owns both requests' progress: the mutations only carry them and report how they settled
	const [flow, dispatch] = useReducer(backgroundFlowReducer, initialBackgroundFlow);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const upload = useMutation({
		mutationFn: async (cropped: Promise<File>) => uploadUserBackground(await cropped),
		onError: () => dispatch({ type: "uploadFailed" }),
		onSuccess: async () => {
			// Awaited, so the crop dialog stays open until the new background shows
			await queryClient.invalidateQueries({ queryKey: userBackgroundQueryOptions().queryKey });
			dispatch({ type: "uploaded" });
		},
	});

	const remove = useMutation({
		mutationFn: deleteUserBackground,
		onError: (error) => {
			toast.danger(extractErrorMessage(error, "Failed to delete background."));
			dispatch({ type: "deleteFailed" });
		},
		onSuccess: () => {
			queryClient.setQueryData(userBackgroundQueryOptions().queryKey, { status: "none" });
			dispatch({ type: "deleted" });
		},
	});

	function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		if (file) dispatch({ file, type: "filePicked" });
		// Cleared, so picking the same file again after its dialog closed is still a change
		event.target.value = "";
	}

	function handleFileDrop(file: File | null) {
		if (file) dispatch({ file, type: "filePicked" });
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
								onPress={() => dispatch({ type: "deleteRequested" })}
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
						<span className="text-xs">{UPLOAD_HINT}</span>
					</span>
				</FileDropzone>
			)}

			<InlineError error={flow.status === "idle" ? flow.error : null} />

			<Suspense>
				{(flow.status === "cropping" || flow.status === "uploading") && (
					<CropBackgroundDialog
						error={flow.status === "cropping" ? flow.error : null}
						file={flow.file}
						isUploading={flow.status === "uploading"}
						onClose={() => dispatch({ type: "dismissed" })}
						onConfirm={(cropped) => {
							dispatch({ type: "uploadStarted" });
							upload.mutate(cropped);
						}}
					/>
				)}

				{(flow.status === "confirmingDelete" || flow.status === "deleting") && (
					<DeleteBackgroundDialog
						isDeleting={flow.status === "deleting"}
						onClose={() => dispatch({ type: "dismissed" })}
						onConfirm={() => {
							dispatch({ type: "deleteStarted" });
							remove.mutate();
						}}
					/>
				)}
			</Suspense>
		</>
	);
}
